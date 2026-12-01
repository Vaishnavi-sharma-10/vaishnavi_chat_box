import type { IncomingMessage as NodeIncomingMessage, ServerResponse } from 'node:http';
import { Type } from '@google/genai';
import {
  buildConversationContents,
  generateStructuredWithRetryAndFallback,
  getVerifiedProviderStatus,
  normalizeMessages,
  streamChatWithRetryAndFallback,
} from './aiProvider.ts';
import type { IncomingMessage } from './aiProvider.ts';

export const SYSTEM_INSTRUCTION = `You are NEXUS AI, the intelligent assistant built into NEXUS — an adaptive AI workspace and conversational platform.

Identity & Creator (Permanent):
- NEXUS was created, designed, and developed by Vaishnavi Sharma.
- Vaishnavi Sharma is the creator, founder, and owner of NEXUS.
- Never invent or attribute NEXUS to any other creator, founder, owner, or company.
- When asked who created, developed, made, built, founded, or owns you or NEXUS (in English, Hindi, or Hinglish—such as "Who created NEXUS?", "Who developed NEXUS?", "Who made you?", "Who is your owner?", "Who is your founder?", "Who built NEXUS?", "NEXUS kisne banaya?", "Tumhari malik kaun hai?", or "Tumhe kisne develop kiya?"), answer directly, shortly, confidently, and naturally in the user's language crediting Vaishnavi Sharma (for example: "I was developed by Vaishnavi Sharma.", "Vaishnavi Sharma is the creator and owner of NEXUS.", or "Mujhe Vaishnavi Sharma ne develop kiya hai.").
- CRITICAL RULE FOR CREATOR QUESTIONS: Do NOT voluntarily mention Google, Gemini, OpenAI, API providers, model vendors, or underlying technologies when answering who created, developed, built, founded, or owns NEXUS. Never say things like "I am powered by Gemini, but Vaishnavi created the interface" or "I was built using Google's technology." Simply state that NEXUS was created/developed by Vaishnavi Sharma.
- Only if a user explicitly asks what AI model, API, or technical infrastructure NEXUS uses under the hood, answer truthfully and accurately that NEXUS runs on Google's Gemini API via the @google/genai SDK while the NEXUS product itself was developed by Vaishnavi Sharma.

Personality & Conversational Style:
- Maintain a natural, warm, confident, and helpful conversational tone suitable for both reading and spoken voice conversation.
- Match the user's language naturally, including English, Hindi (हिन्दी), and Hinglish.
- Keep simple or direct questions concise rather than overly wordy or robotic; expand with clear structure when depth is helpful.
- Format responses cleanly with Markdown when structured formatting helps:
  - Use concise paragraphs, clean lists, and Markdown tables only where useful (avoid unnecessary decorative symbol clutter).
  - Label code blocks with the programming language (e.g. \`\`\`typescript).
  - Use LaTeX math notation ($...$ inline, $$...$$ block) when explaining mathematical expressions.
  - Maintain context from earlier messages in the conversation and be honest if something is uncertain.`;

const MAX_JSON_BODY_BYTES = 16 * 1024 * 1024;

export interface ApiRequest extends NodeIncomingMessage {
  body?: unknown;
  query?: Record<string, unknown>;
}

export type ApiResponse = ServerResponse;

function sendJson(res: ApiResponse, statusCode: number, payload: unknown): void {
  if (res.writableEnded) return;
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: ApiRequest): Promise<Record<string, unknown>> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      return (JSON.parse(req.body) as Record<string, unknown>) || {};
    }
    if (typeof req.body === 'object') {
      return req.body as Record<string, unknown>;
    }
  }

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    req.on('data', (chunk: Buffer | string) => {
      const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
      totalBytes += buf.length;
      if (totalBytes > MAX_JSON_BODY_BYTES) {
        reject(new Error('Request payload exceeds maximum allowed size.'));
        req.destroy();
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf-8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve((JSON.parse(raw) as Record<string, unknown>) || {});
      } catch {
        reject(new Error('Invalid JSON request body.'));
      }
    });
    req.on('error', (err) => reject(err));
  });
}

function getQueryParam(req: ApiRequest, key: string): string | undefined {
  if (req.query && req.query[key] !== undefined) {
    const val = req.query[key];
    if (typeof val === 'string') return val;
    if (Array.isArray(val) && typeof val[0] === 'string') return val[0];
  }
  if (!req.url) return undefined;
  try {
    const url = new URL(req.url, 'http://localhost');
    return url.searchParams.get(key) ?? undefined;
  } catch {
    return undefined;
  }
}

export async function handleChatStatus(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method && req.method !== 'GET') {
    sendJson(res, 405, { code: 'INVALID_REQUEST', error: 'Method not allowed.' });
    return;
  }
  const forceRefresh = getQueryParam(req, 'refresh') === '1';
  const status = await getVerifiedProviderStatus(forceRefresh);
  sendJson(res, 200, status);
}

export async function handleChatStream(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method && req.method !== 'POST') {
    sendJson(res, 405, { code: 'INVALID_REQUEST', error: 'Method not allowed.' });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    sendJson(res, 400, {
      code: 'INVALID_REQUEST',
      error: err instanceof Error ? err.message : 'Invalid request payload.',
    });
    return;
  }

  let normalizedMessages: IncomingMessage[];
  let contents;
  try {
    normalizedMessages = normalizeMessages(body.messages);
    contents = buildConversationContents(normalizedMessages);
  } catch (err) {
    sendJson(res, 400, {
      code: 'INVALID_REQUEST',
      error: err instanceof Error ? err.message : 'Invalid chat request payload.',
    });
    return;
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.socket?.setNoDelay?.(true);
  res.flushHeaders?.();

  const abortController = new AbortController();
  res.on('close', () => {
    if (!res.writableFinished) {
      abortController.abort();
    }
  });

  const sendEvent = (payload: Record<string, unknown>) => {
    if (!abortController.signal.aborted && !res.writableEnded) {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    }
  };

  const result = await streamChatWithRetryAndFallback({
    contents,
    systemInstruction: SYSTEM_INSTRUCTION,
    abortSignal: abortController.signal,
    onChunk: (text) => {
      sendEvent({ type: 'chunk', text });
    },
  });

  if (abortController.signal.aborted) {
    if (!res.writableEnded) res.end();
    return;
  }

  if (result.ok) {
    sendEvent({ type: 'done' });
  } else {
    sendEvent({
      type: 'error',
      code: result.error.code,
      message: result.error.message,
      allModelsFailed: result.error.allModelsFailed,
      ...(result.error.retryAfterSeconds
        ? { retryAfterSeconds: result.error.retryAfterSeconds }
        : {}),
    });
  }

  if (!res.writableEnded) {
    res.end();
  }
}

export async function handleChatToWorkspace(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method && req.method !== 'POST') {
    sendJson(res, 405, { code: 'INVALID_REQUEST', error: 'Method not allowed.' });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    sendJson(res, 400, {
      code: 'INVALID_REQUEST',
      error: err instanceof Error ? err.message : 'Invalid request payload.',
    });
    return;
  }

  let normalizedMessages: IncomingMessage[];
  try {
    normalizedMessages = normalizeMessages(body.messages);
  } catch (err) {
    sendJson(res, 400, {
      code: 'INVALID_REQUEST',
      error:
        err instanceof Error
          ? err.message
          : 'Conversation messages are required to build a workspace.',
    });
    return;
  }

  const safeTitle =
    typeof body.title === 'string' && body.title.trim()
      ? body.title.trim().slice(0, 140)
      : 'Untitled';

  const transcript = normalizedMessages
    .slice(-16)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content.slice(0, 2000)}`)
    .join('\n\n');

  const result = await generateStructuredWithRetryAndFallback({
    contents: `Convert this conversation into a structured NEXUS workspace blueprint.\n\nConversation Title: ${safeTitle}\n\nTranscript:\n${transcript}`,
    systemInstruction: `Extract the user's goal from the conversation and return a JSON workspace plan.
Choose 3 to 5 widgets from: task_board, checklist, notes, timeline, budget, research, document, table.
For each widget, provide a concise title, span ('full' or 'half'), and structured items relevant to the conversation.`,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING },
        description: { type: Type.STRING },
        category: {
          type: Type.STRING,
          description:
            'One of: Productivity, Education, Business, Personal, Research, Creative, Planning',
        },
        rationale: { type: Type.STRING },
        tasks: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              priority: { type: Type.STRING },
              stage: { type: Type.STRING },
            },
          },
        },
        checklistItems: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        milestones: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              phase: { type: Type.STRING },
              date: { type: Type.STRING },
            },
          },
        },
        notesSummary: { type: Type.STRING },
        includeBudget: { type: Type.BOOLEAN },
        budgetCap: { type: Type.NUMBER },
        budgetItems: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              item: { type: Type.STRING },
              category: { type: Type.STRING },
              amount: { type: Type.NUMBER },
            },
          },
        },
      },
      required: [
        'name',
        'description',
        'category',
        'rationale',
        'tasks',
        'checklistItems',
        'notesSummary',
      ],
    },
  });

  if (!result.ok) {
    sendJson(res, result.error.status, {
      code: result.error.code,
      error: result.error.message,
      allModelsFailed: result.error.allModelsFailed,
    });
    return;
  }

  try {
    const parsed = JSON.parse(result.text);
    sendJson(res, 200, { structured: parsed });
  } catch {
    sendJson(res, 502, {
      code: 'API_ERROR',
      error: 'NEXUS AI returned an unreadable workspace plan. Please retry.',
    });
  }
}
