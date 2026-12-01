import { GoogleGenAI, ThinkingLevel } from '@google/genai';

export type ChatErrorCode =
  | 'API_KEY_MISSING'
  | 'API_KEY_INVALID'
  | 'MODEL_UNAVAILABLE'
  | 'RATE_LIMITED'
  | 'UNSUPPORTED_MODEL'
  | 'NETWORK_ERROR'
  | 'INVALID_REQUEST'
  | 'API_ERROR';

export interface ConfiguredModelSpec {
  id: string;
  supportsThinkingLevel: boolean;
}

export interface VerifiedModelOption extends ConfiguredModelSpec {
  verified: boolean;
}

export interface ProviderStatusResult {
  configured: boolean;
  keyValid: boolean;
  ready: boolean;
  errorCode?: ChatErrorCode;
  statusMessage?: string;
}

export interface ClassifiedError {
  status: number;
  code: ChatErrorCode;
  message: string;
  retryable: boolean;
  retryAfterSeconds?: number;
}

export interface IncomingAttachment {
  name: string;
  mimeType: string;
  kind: 'image' | 'pdf' | 'text' | 'unsupported';
  data?: string;
  size: number;
}

export interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
  attachments?: IncomingAttachment[];
}

export const MAX_ATTACHMENT_BYTES = 8 * 1024 * 1024; // 8 MB
const MAX_CHAT_HISTORY_MESSAGES = 14;
const RECENT_ATTACHMENT_TURN_WINDOW = 2;
const MAX_OLDER_MESSAGE_CHARS = 12000;
const STREAM_FIRST_CHUNK_TIMEOUT_MS = 18000;
const STRUCTURED_REQUEST_TIMEOUT_MS = 30000;

const ALLOWED_INLINE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'application/pdf',
]);

/**
 * Internal supported model registry configured via environment or verified defaults.
 * - gemini-3.1-flash-lite: ultra-fast, minimal-thinking model ideal for low-latency chat.
 * - gemini-4-hydrogen: balanced general model used as fallback or for structured workspace synthesis.
 * Provider/model identifiers stay strictly internal to the server AI service.
 */
const KNOWN_MODEL_SPECS: Record<string, ConfiguredModelSpec> = {
  'gemini-3.1-flash-lite': {
    id: 'gemini-3.1-flash-lite',
    supportsThinkingLevel: false,
  },
  'gemini-4-hydrogen': {
    id: 'gemini-4-hydrogen',
    supportsThinkingLevel: true,
  },
};

function parseConfiguredModelIds(preferFast = true): string[] {
  const envPrimary = process.env.GEMINI_PRIMARY_MODEL?.trim();
  const envFallbacks = (process.env.GEMINI_FALLBACK_MODELS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const defaultOrder = preferFast
    ? ['gemini-3.1-flash-lite', 'gemini-4-hydrogen']
    : ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
  const combined: string[] = [];

  if (envPrimary) combined.push(envPrimary);
  for (const fb of envFallbacks) {
    if (!combined.includes(fb)) combined.push(fb);
  }
  for (const def of defaultOrder) {
    if (!combined.includes(def)) combined.push(def);
  }

  return combined;
}

function getDefaultThinkingLevel(): 'LOW' | 'MEDIUM' | 'HIGH' {
  const envLevel = process.env.GEMINI_THINKING_LEVEL?.trim().toUpperCase();
  if (envLevel === 'HIGH' || envLevel === 'MEDIUM' || envLevel === 'LOW') {
    return envLevel;
  }
  // LOW minimizes first-token latency when a thinking-capable fallback model is used
  return 'LOW';
}

function getSpecForModel(id: string): ConfiguredModelSpec {
  const known = KNOWN_MODEL_SPECS[id];
  if (known) return known;
  return {
    id,
    supportsThinkingLevel: id.startsWith('gemini-4-') || id.startsWith('gemini-3-'),
  };
}

export function getConfiguredApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return key;
}

export function createAIClient(): GoogleGenAI | null {
  const apiKey = getConfiguredApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractCleanErrorMessage(raw: string): string {
  let current = raw.trim();
  for (let i = 0; i < 4; i++) {
    if (!current.startsWith('{')) break;
    try {
      const parsed = JSON.parse(current) as {
        message?: string;
        error?: { message?: string } | string;
      };
      if (typeof parsed.error === 'object' && parsed.error?.message) {
        current = parsed.error.message.trim();
      } else if (typeof parsed.error === 'string') {
        current = parsed.error.trim();
      } else if (typeof parsed.message === 'string') {
        current = parsed.message.trim();
      } else {
        break;
      }
    } catch {
      break;
    }
  }
  return current;
}

function parseRetryAfterSeconds(err: unknown, rawText: string): number | undefined {
  const errObj = err as {
    headers?: { get?: (k: string) => string | null } | Record<string, string | undefined>;
    response?: { headers?: { get?: (k: string) => string | null } | Record<string, string | undefined> };
  } | null;

  const headerSources = [errObj?.headers, errObj?.response?.headers];
  for (const h of headerSources) {
    if (!h) continue;
    const val =
      typeof (h as { get?: (k: string) => string | null }).get === 'function'
        ? (h as { get: (k: string) => string | null }).get('retry-after')
        : (h as Record<string, string | undefined>)['retry-after'];
    if (val) {
      const asNum = Number(val);
      if (Number.isFinite(asNum) && asNum > 0) {
        return Math.min(Math.ceil(asNum), 8);
      }
      const parsedDate = Date.parse(val);
      if (Number.isFinite(parsedDate)) {
        const diffSec = Math.ceil((parsedDate - Date.now()) / 1000);
        if (diffSec > 0) return Math.min(diffSec, 8);
      }
    }
  }

  const delayMatch = /"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i.exec(rawText);
  if (delayMatch) {
    const secs = Math.ceil(Number(delayMatch[1]));
    if (Number.isFinite(secs) && secs > 0) return Math.min(secs, 8);
  }

  const textMatch = /retry (?:in|after)\s+(\d+(?:\.\d+)?)\s*s/i.exec(rawText);
  if (textMatch) {
    const secs = Math.ceil(Number(textMatch[1]));
    if (Number.isFinite(secs) && secs > 0) return Math.min(secs, 8);
  }

  return undefined;
}

export function classifyProviderError(err: unknown): ClassifiedError {
  const errRecord = err as { status?: number; code?: string | number; message?: unknown; name?: string } | null;
  const httpStatus = typeof errRecord?.status === 'number' ? errRecord.status : undefined;
  const rawMessage =
    err instanceof Error
      ? err.message
      : typeof errRecord?.message === 'string'
      ? errRecord.message
      : String(err);
  const cleanMessage = extractCleanErrorMessage(rawMessage);
  const combinedLower = `${rawMessage} ${cleanMessage}`.toLowerCase();
  const retryAfterSeconds = parseRetryAfterSeconds(err, rawMessage);

  if (
    httpStatus === 401 ||
    httpStatus === 403 ||
    combinedLower.includes('api_key_invalid') ||
    combinedLower.includes('api key not valid') ||
    combinedLower.includes('permission_denied') ||
    combinedLower.includes('unauthenticated') ||
    combinedLower.includes('insufficient authentication scopes')
  ) {
    return {
      status: 403,
      code: 'API_KEY_INVALID',
      message:
        'AI service authentication failed. Verify that a valid server API secret is configured in Settings > Secrets.',
      retryable: false,
    };
  }

  if (
    httpStatus === 429 ||
    combinedLower.includes('resource_exhausted') ||
    combinedLower.includes('quota') ||
    combinedLower.includes('rate limit') ||
    combinedLower.includes('too many requests')
  ) {
    return {
      status: 429,
      code: 'RATE_LIMITED',
      message: retryAfterSeconds
        ? `NEXUS AI is temporarily rate-limited. Please wait ${retryAfterSeconds}s and retry.`
        : 'NEXUS AI rate limit or quota was reached. Wait a moment before retrying or check your secret configuration.',
      retryable: true,
      retryAfterSeconds,
    };
  }

  if (
    httpStatus === 503 ||
    httpStatus === 502 ||
    httpStatus === 504 ||
    combinedLower.includes('unavailable') ||
    combinedLower.includes('high demand') ||
    combinedLower.includes('overloaded') ||
    combinedLower.includes('service unavailable') ||
    combinedLower.includes('timed out') ||
    combinedLower.includes('timeout')
  ) {
    return {
      status: 503,
      code: 'MODEL_UNAVAILABLE',
      message:
        'NEXUS AI took too long to respond or is experiencing high demand. Please retry.',
      retryable: true,
      retryAfterSeconds,
    };
  }

  if (
    httpStatus === 404 ||
    combinedLower.includes('not_found') ||
    combinedLower.includes('is not found') ||
    combinedLower.includes('not supported for generatecontent') ||
    combinedLower.includes('unsupported model')
  ) {
    return {
      status: 404,
      code: 'UNSUPPORTED_MODEL',
      message:
        'The configured AI engine endpoint is unavailable in this environment.',
      retryable: false,
    };
  }

  if (
    combinedLower.includes('econnreset') ||
    combinedLower.includes('econnrefused') ||
    combinedLower.includes('etimedout') ||
    combinedLower.includes('enotfound') ||
    combinedLower.includes('fetch failed') ||
    combinedLower.includes('socket hang up') ||
    combinedLower.includes('network error')
  ) {
    return {
      status: 502,
      code: 'NETWORK_ERROR',
      message:
        'Connection to NEXUS AI was interrupted. Check connectivity and retry.',
      retryable: true,
    };
  }

  if (
    httpStatus === 400 ||
    combinedLower.includes('invalid_argument') ||
    combinedLower.includes('bad request')
  ) {
    return {
      status: 400,
      code: 'INVALID_REQUEST',
      message:
        'The message or attachment could not be processed. Check your input and try again.',
      retryable: false,
    };
  }

  return {
    status: httpStatus && httpStatus >= 400 && httpStatus < 600 ? httpStatus : 500,
    code: 'API_ERROR',
    message: 'NEXUS AI encountered an unexpected issue while responding. Please retry.',
    retryable: false,
  };
}

interface VerificationCacheEntry {
  expiresAt: number;
  status: ProviderStatusResult;
  verifiedModels: VerifiedModelOption[];
}

let verificationCache: VerificationCacheEntry | null = null;
const CACHE_TTL_MS = 15 * 60 * 1000;

async function discoverFallbackModels(ai: GoogleGenAI): Promise<VerifiedModelOption[]> {
  const discoveredModels = new Map<string, boolean>();
  const pager = await ai.models.list({ config: { pageSize: 100 } });
  for await (const m of pager) {
    if (!m.name) continue;
    const shortName = m.name.replace(/^models\//, '');
    const actions = Array.isArray(m.supportedActions) ? m.supportedActions : [];
    const supportsGen =
      actions.length === 0 || actions.includes('generateContent');
    discoveredModels.set(shortName, supportsGen);
  }

  const fallbackCandidates = Array.from(discoveredModels.entries())
    .filter(([name, supportsGen]) => {
      if (!supportsGen) return false;
      const lower = name.toLowerCase();
      if (!lower.startsWith('gemini-')) return false;
      if (
        lower.startsWith('gemini-1.') ||
        lower.startsWith('gemini-2.0') ||
        lower === 'gemini-pro' ||
        lower.startsWith('gemini-pro-')
      ) {
        return false;
      }
      if (
        lower.includes('image') ||
        lower.includes('tts') ||
        lower.includes('live') ||
        lower.includes('transcribe') ||
        lower.includes('embedding') ||
        lower.includes('robotics') ||
        lower.includes('computer-use')
      ) {
        return false;
      }
      return true;
    })
    .map(([name]) => name)
    .sort((a, b) => {
      const score = (id: string) =>
        (id.includes('flash-lite') ? 4 : id.includes('flash') ? 3 : id.includes('pro') ? 2 : 1) +
        (id.includes('2.5') || id.includes('3.') || id.includes('4-') ? 2 : 0);
      return score(b) - score(a);
    });

  return fallbackCandidates.slice(0, 3).map((id) => ({
    id,
    supportsThinkingLevel:
      id.startsWith('gemini-4-') || id.startsWith('gemini-3-') || id.startsWith('gemini-2.5-'),
    verified: true,
  }));
}

async function resolveVerifiedState(forceRefresh = false): Promise<{
  status: ProviderStatusResult;
  verifiedModels: VerifiedModelOption[];
}> {
  const modelIds = parseConfiguredModelIds(true);
  const ai = createAIClient();

  if (!ai) {
    return {
      status: {
        configured: false,
        keyValid: false,
        ready: false,
        errorCode: 'API_KEY_MISSING',
        statusMessage:
          'NEXUS AI is not configured on the server yet. Add your API secret in Settings > Secrets.',
      },
      verifiedModels: [],
    };
  }

  if (!forceRefresh && verificationCache && verificationCache.expiresAt > Date.now()) {
    return {
      status: verificationCache.status,
      verifiedModels: verificationCache.verifiedModels,
    };
  }

  const verifiedModels: VerifiedModelOption[] = [];

  // Fast single-model check first instead of scanning 100 models on cold starts
  for (const id of modelIds) {
    try {
      const modelInfo = await ai.models.get({ model: id });
      const actions = Array.isArray(modelInfo.supportedActions)
        ? modelInfo.supportedActions
        : [];
      const supportsGen =
        actions.length === 0 || actions.includes('generateContent');
      if (supportsGen) {
        verifiedModels.push({ ...getSpecForModel(id), verified: true });
        break;
      }
    } catch (err) {
      const classified = classifyProviderError(err);
      if (classified.code === 'API_KEY_INVALID') {
        const entry: VerificationCacheEntry = {
          expiresAt: Date.now() + 30_000,
          status: {
            configured: true,
            keyValid: false,
            ready: false,
            errorCode: classified.code,
            statusMessage: classified.message,
          },
          verifiedModels: [],
        };
        verificationCache = entry;
        return { status: entry.status, verifiedModels: [] };
      }
    }
  }

  // Only list models if none of the default configured models responded to get()
  if (verifiedModels.length === 0) {
    try {
      const discovered = await discoverFallbackModels(ai);
      verifiedModels.push(...discovered);
    } catch (err) {
      const classified = classifyProviderError(err);
      if (classified.code === 'API_KEY_INVALID') {
        const entry: VerificationCacheEntry = {
          expiresAt: Date.now() + 30_000,
          status: {
            configured: true,
            keyValid: false,
            ready: false,
            errorCode: classified.code,
            statusMessage: classified.message,
          },
          verifiedModels: [],
        };
        verificationCache = entry;
        return { status: entry.status, verifiedModels: [] };
      }
    }
  }

  const ready = verifiedModels.length > 0;
  const entry: VerificationCacheEntry = {
    expiresAt: Date.now() + (ready ? CACHE_TTL_MS : 30_000),
    status: {
      configured: true,
      keyValid: true,
      ready,
      ...(ready
        ? {}
        : {
            errorCode: 'UNSUPPORTED_MODEL' as ChatErrorCode,
            statusMessage:
              'NEXUS AI service endpoints could not be verified for this secret configuration.',
          }),
    },
    verifiedModels,
  };

  verificationCache = entry;
  return { status: entry.status, verifiedModels };
}

export async function getVerifiedProviderStatus(
  forceRefresh = false
): Promise<ProviderStatusResult> {
  const { status } = await resolveVerifiedState(forceRefresh);
  return status;
}

export function normalizeMessages(raw: unknown): IncomingMessage[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error('Conversation messages array is required.');
  }
  const normalized: IncomingMessage[] = [];
  for (const item of raw.slice(-MAX_CHAT_HISTORY_MESSAGES)) {
    if (!item || typeof item !== 'object') {
      throw new Error('Invalid message entry.');
    }
    const candidate = item as Record<string, unknown>;
    const role =
      candidate.role === 'assistant' ? 'assistant' : candidate.role === 'user' ? 'user' : null;
    if (!role) {
      throw new Error('Message role must be user or assistant.');
    }
    const content = typeof candidate.content === 'string' ? candidate.content : '';
    const rawAttachments = Array.isArray(candidate.attachments)
      ? candidate.attachments.slice(0, 6)
      : undefined;

    const attachments: IncomingAttachment[] | undefined = rawAttachments?.map((att) => {
      if (!att || typeof att !== 'object') {
        throw new Error('Invalid attachment entry.');
      }
      const a = att as Record<string, unknown>;
      const size = typeof a.size === 'number' && Number.isFinite(a.size) ? a.size : 0;
      const name = typeof a.name === 'string' ? a.name.slice(0, 255) : 'attachment';
      const mimeType = typeof a.mimeType === 'string' ? a.mimeType : '';
      const kind =
        a.kind === 'image' || a.kind === 'pdf' || a.kind === 'text' || a.kind === 'unsupported'
          ? a.kind
          : 'unsupported';
      const data = typeof a.data === 'string' ? a.data : undefined;
      return { name, mimeType, kind, data, size };
    });

    const hasValidAttachments = Boolean(
      attachments?.some((a) => a.kind !== 'unsupported' && a.data)
    );
    if (!content.trim() && !hasValidAttachments) {
      continue;
    }

    normalized.push({ role, content, attachments });
  }

  if (normalized.length === 0) {
    throw new Error('At least one non-empty message or attachment is required.');
  }
  return normalized;
}

export function buildProviderParts(
  msg: IncomingMessage,
  options?: { includeBinaryAttachments?: boolean; isLatestTurn?: boolean }
) {
  const includeBinary = options?.includeBinaryAttachments ?? true;
  const isLatest = options?.isLatestTurn ?? true;
  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

  if (Array.isArray(msg.attachments)) {
    for (const att of msg.attachments) {
      if (att.size > MAX_ATTACHMENT_BYTES) {
        throw new Error(`Attachment "${att.name}" exceeds the 8 MB limit.`);
      }
      if ((att.kind === 'image' || att.kind === 'pdf') && att.data && att.mimeType) {
        if (!ALLOWED_INLINE_MIMES.has(att.mimeType)) {
          throw new Error(`Unsupported inline MIME type for "${att.name}".`);
        }
        if (includeBinary) {
          parts.push({
            inlineData: {
              mimeType: att.mimeType,
              data: att.data,
            },
          });
        } else {
          parts.push({ text: `[Previously attached ${att.kind}: ${att.name}]` });
        }
      } else if (att.kind === 'text' && typeof att.data === 'string') {
        const limit = isLatest ? 60000 : 8000;
        parts.push({
          text: `[Attached file: ${att.name}]\n\`\`\`\n${att.data.slice(0, limit)}\n\`\`\``,
        });
      }
    }
  }

  const trimmedContent = msg.content.trim();
  if (trimmedContent) {
    const text =
      isLatest || msg.content.length <= MAX_OLDER_MESSAGE_CHARS
        ? msg.content
        : `${msg.content.slice(0, MAX_OLDER_MESSAGE_CHARS)}\n…[truncated earlier context]`;
    parts.push({ text });
  } else if (parts.length > 0) {
    parts.push({ text: 'Please analyze the attached file(s).' });
  }

  return parts;
}

export function buildConversationContents(messages: IncomingMessage[]) {
  const total = messages.length;
  return messages.map((m, idx) => {
    const isLatestTurn = idx === total - 1;
    const includeBinaryAttachments = idx >= total - RECENT_ATTACHMENT_TURN_WINDOW;
    return {
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: buildProviderParts(m, { includeBinaryAttachments, isLatestTurn }),
    };
  });
}

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(new Error('Aborted'));
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new Error('Aborted'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function computeBackoffMs(attempt: number, retryAfterSeconds?: number): number {
  if (retryAfterSeconds && retryAfterSeconds > 0) {
    return Math.min(retryAfterSeconds * 1000, 3500);
  }
  const base = 250 * Math.pow(2, attempt - 1);
  const jitter = Math.floor(Math.random() * 100);
  return Math.min(base + jitter, 1600);
}

function resolveThinkingConfig(
  modelSpec: ConfiguredModelSpec
): { thinkingLevel: ThinkingLevel } | undefined {
  if (!modelSpec.supportsThinkingLevel) return undefined;
  const level = getDefaultThinkingLevel();
  if (level === 'LOW') return { thinkingLevel: ThinkingLevel.LOW };
  if (level === 'MEDIUM') return { thinkingLevel: ThinkingLevel.MEDIUM };
  return { thinkingLevel: ThinkingLevel.HIGH };
}

function getDirectCandidateSpecs(preferFast = true): ConfiguredModelSpec[] {
  if (verificationCache && verificationCache.expiresAt > Date.now() && verificationCache.verifiedModels.length > 0) {
    const cachedIds = verificationCache.verifiedModels.map((m) => m.id);
    if (preferFast) {
      return verificationCache.verifiedModels;
    }
    const ordered = parseConfiguredModelIds(false).filter((id) => cachedIds.includes(id));
    if (ordered.length > 0) {
      return ordered.map(getSpecForModel);
    }
  }
  return parseConfiguredModelIds(preferFast).map(getSpecForModel);
}

export interface StreamWithFallbackOptions {
  contents: Array<{ role: string; parts: ReturnType<typeof buildProviderParts> }>;
  systemInstruction: string;
  abortSignal: AbortSignal;
  onChunk: (text: string) => void;
}

export interface ExecutionFailure {
  code: ChatErrorCode;
  status: number;
  message: string;
  allModelsFailed: boolean;
  retryAfterSeconds?: number;
}

export async function streamChatWithRetryAndFallback(
  options: StreamWithFallbackOptions
): Promise<{ ok: true } | { ok: false; error: ExecutionFailure }> {
  const ai = createAIClient();
  if (!ai) {
    return {
      ok: false,
      error: {
        code: 'API_KEY_MISSING',
        status: 503,
        message:
          'NEXUS AI is not configured on the server yet. Add your API secret in Settings > Secrets to start chatting.',
        allModelsFailed: true,
      },
    };
  }

  // Start streaming immediately without blocking on models.list() preflight calls.
  const candidates = getDirectCandidateSpecs(true);
  const maxAttemptsPerCandidate = candidates.length > 1 ? 1 : 2;
  let lastError: ClassifiedError | null = null;
  let sawUnsupportedModel = false;

  const tryCandidateStream = async (
    candidate: ConfiguredModelSpec,
    maxAttempts: number
  ): Promise<{ ok: true } | { ok: false; fatal?: ExecutionFailure }> => {
    const thinkingConfig = resolveThinkingConfig(candidate);

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      if (options.abortSignal.aborted) {
        return {
          ok: false,
          fatal: {
            code: 'API_ERROR',
            status: 499,
            message: 'Request cancelled.',
            allModelsFailed: false,
          },
        };
      }

      const attemptController = new AbortController();
      const onCallerAbort = () => attemptController.abort();
      options.abortSignal.addEventListener('abort', onCallerAbort, { once: true });

      let emittedAnyChunk = false;
      let timedOutBeforeFirstChunk = false;

      const firstChunkTimer = setTimeout(() => {
        if (!emittedAnyChunk) {
          timedOutBeforeFirstChunk = true;
          attemptController.abort();
        }
      }, STREAM_FIRST_CHUNK_TIMEOUT_MS);

      try {
        const stream = await ai.models.generateContentStream({
          model: candidate.id,
          contents: options.contents,
          config: {
            abortSignal: attemptController.signal,
            systemInstruction: options.systemInstruction,
            ...(thinkingConfig ? { thinkingConfig } : {}),
          },
        });

        for await (const chunk of stream) {
          if (options.abortSignal.aborted) {
            clearTimeout(firstChunkTimer);
            options.abortSignal.removeEventListener('abort', onCallerAbort);
            return { ok: true };
          }
          const text = chunk.text;
          if (text) {
            if (!emittedAnyChunk) {
              emittedAnyChunk = true;
              clearTimeout(firstChunkTimer);
            }
            options.onChunk(text);
          }
        }

        clearTimeout(firstChunkTimer);
        options.abortSignal.removeEventListener('abort', onCallerAbort);
        return { ok: true };
      } catch (err) {
        clearTimeout(firstChunkTimer);
        options.abortSignal.removeEventListener('abort', onCallerAbort);

        if (options.abortSignal.aborted) {
          return {
            ok: false,
            fatal: {
              code: 'API_ERROR',
              status: 499,
              message: 'Request cancelled.',
              allModelsFailed: false,
            },
          };
        }

        const classified: ClassifiedError = timedOutBeforeFirstChunk
          ? {
              status: 504,
              code: 'MODEL_UNAVAILABLE',
              message:
                'NEXUS AI took too long to respond. Please retry in a moment.',
              retryable: true,
            }
          : classifyProviderError(err);

        lastError = classified;
        if (classified.code === 'UNSUPPORTED_MODEL') {
          sawUnsupportedModel = true;
        }

        if (emittedAnyChunk) {
          return {
            ok: false,
            fatal: {
              code: classified.code,
              status: classified.status,
              message: classified.message,
              allModelsFailed: false,
              retryAfterSeconds: classified.retryAfterSeconds,
            },
          };
        }

        if (!classified.retryable) {
          if (
            classified.code === 'API_KEY_INVALID' ||
            classified.code === 'INVALID_REQUEST'
          ) {
            return {
              ok: false,
              fatal: {
                code: classified.code,
                status: classified.status,
                message: classified.message,
                allModelsFailed: false,
              },
            };
          }
          break;
        }

        if (attempt < maxAttempts) {
          const waitMs = computeBackoffMs(attempt, classified.retryAfterSeconds);
          try {
            await sleepWithAbort(waitMs, options.abortSignal);
          } catch {
            return {
              ok: false,
              fatal: {
                code: 'API_ERROR',
                status: 499,
                message: 'Request cancelled.',
                allModelsFailed: false,
              },
            };
          }
        }
      }
    }

    return { ok: false };
  };

  for (const candidate of candidates) {
    const res = await tryCandidateStream(candidate, maxAttemptsPerCandidate);
    if (res.ok) return { ok: true };
    if (res.fatal) return { ok: false, error: res.fatal };
  }

  // On-demand fallback discovery only if configured model aliases returned 404
  if (sawUnsupportedModel) {
    try {
      const discovered = await discoverFallbackModels(ai);
      const triedIds = new Set(candidates.map((c) => c.id));
      for (const fallback of discovered) {
        if (triedIds.has(fallback.id)) continue;
        const res = await tryCandidateStream(fallback, 1);
        if (res.ok) return { ok: true };
        if (res.fatal) return { ok: false, error: res.fatal };
      }
    } catch {
      // Fall through to final error
    }
  }

  const finalErr: ClassifiedError = lastError || {
    status: 503,
    code: 'MODEL_UNAVAILABLE',
    message: 'NEXUS AI is temporarily busy. Please retry in a moment.',
    retryable: true,
  };

  return {
    ok: false,
    error: {
      code: finalErr.code,
      status: finalErr.status,
      message: finalErr.message,
      allModelsFailed: true,
      retryAfterSeconds: finalErr.retryAfterSeconds,
    },
  };
}

export async function generateStructuredWithRetryAndFallback(params: {
  contents: string;
  systemInstruction: string;
  responseSchema: Record<string, unknown>;
}): Promise<{ ok: true; text: string } | { ok: false; error: ExecutionFailure }> {
  const ai = createAIClient();
  if (!ai) {
    return {
      ok: false,
      error: {
        code: 'API_KEY_MISSING',
        status: 503,
        message: 'NEXUS AI is not configured on the server.',
        allModelsFailed: true,
      },
    };
  }

  const candidates = getDirectCandidateSpecs(false);
  const maxAttemptsPerCandidate = candidates.length > 1 ? 1 : 2;
  let lastError: ClassifiedError | null = null;

  for (const candidate of candidates) {
    const thinkingConfig = resolveThinkingConfig(candidate);
    for (let attempt = 1; attempt <= maxAttemptsPerCandidate; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), STRUCTURED_REQUEST_TIMEOUT_MS);

      try {
        const response = await ai.models.generateContent({
          model: candidate.id,
          contents: params.contents,
          config: {
            abortSignal: controller.signal,
            systemInstruction: params.systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: params.responseSchema,
            ...(thinkingConfig ? { thinkingConfig } : {}),
          },
        });
        clearTimeout(timer);
        const rawText = (response.text ?? '').trim();
        if (!rawText) {
          throw new Error('Empty structured response.');
        }
        return { ok: true, text: rawText };
      } catch (err) {
        clearTimeout(timer);
        const classified = classifyProviderError(err);
        lastError = classified;
        if (!classified.retryable) {
          if (classified.code === 'API_KEY_INVALID' || classified.code === 'INVALID_REQUEST') {
            return {
              ok: false,
              error: {
                code: classified.code,
                status: classified.status,
                message: classified.message,
                allModelsFailed: false,
              },
            };
          }
          break;
        }
        if (attempt < maxAttemptsPerCandidate) {
          const waitMs = computeBackoffMs(attempt, classified.retryAfterSeconds);
          await sleepWithAbort(waitMs);
        }
      }
    }
  }

  const finalErr: ClassifiedError = lastError || {
    status: 503,
    code: 'MODEL_UNAVAILABLE',
    message: 'NEXUS AI is temporarily unavailable. Please retry shortly.',
    retryable: true,
  };

  return {
    ok: false,
    error: {
      code: finalErr.code,
      status: finalErr.status,
      message: finalErr.message,
      allModelsFailed: true,
      retryAfterSeconds: finalErr.retryAfterSeconds,
    },
  };
}
