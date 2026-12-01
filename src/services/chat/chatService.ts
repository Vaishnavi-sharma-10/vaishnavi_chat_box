import type {
  ChatErrorCode,
  ChatErrorInfo,
  ChatMessage,
  ChatProviderStatus,
} from '../../chat/types/chat';
import type { WorkspacePlan } from '../../types/ai';
import type { WorkspaceCategory } from '../../types/workspace';
import { createId } from '../../utils/id';

export async function fetchChatStatus(forceRefresh = false): Promise<ChatProviderStatus> {
  const url = forceRefresh ? '/api/chat/status?refresh=1' : '/api/chat/status';
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('Unable to reach NEXUS AI backend status endpoint.');
  }
  return (await res.json()) as ChatProviderStatus;
}

interface StreamChatParams {
  messages: ChatMessage[];
  signal: AbortSignal;
  onChunk: (text: string) => void;
  onDone: () => void;
  onError: (info: ChatErrorInfo) => void;
}

const MAX_CLIENT_CONTEXT_MESSAGES = 14;
const CLIENT_RECENT_BINARY_WINDOW = 2;
const STREAM_IDLE_TIMEOUT_MS = 28000;

export async function streamChatResponse({
  messages,
  signal,
  onChunk,
  onDone,
  onError,
}: StreamChatParams): Promise<void> {
  // Exclude errored or empty messages and keep a lean recent context window
  const validHistory = messages
    .filter((m) => {
      if (m.status === 'error') return false;
      const hasContent = m.content.trim().length > 0;
      const hasValidAttachments = Boolean(
        m.attachments?.some((a) => a.kind !== 'unsupported' && a.data)
      );
      return hasContent || hasValidAttachments;
    })
    .slice(-MAX_CLIENT_CONTEXT_MESSAGES);

  const payloadMessages = validHistory.map((m, idx) => {
    const keepBinaryData = idx >= validHistory.length - CLIENT_RECENT_BINARY_WINDOW;
    return {
      role: m.role,
      content: m.content,
      attachments: m.attachments
        ?.filter((a) => a.kind !== 'unsupported' && a.data)
        .map((a) => ({
          name: a.name,
          mimeType: a.mimeType,
          kind: a.kind,
          data:
            keepBinaryData || a.kind === 'text'
              ? a.kind === 'text' && !keepBinaryData
                ? a.data?.slice(0, 4000)
                : a.data
              : undefined,
          size: a.size,
        })),
    };
  });

  const internalController = new AbortController();
  let timedOut = false;

  const onCallerAbort = () => internalController.abort();
  if (signal.aborted) return;
  signal.addEventListener('abort', onCallerAbort, { once: true });

  let idleTimer: ReturnType<typeof setTimeout> | null = null;
  const resetIdleTimer = () => {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      timedOut = true;
      internalController.abort();
    }, STREAM_IDLE_TIMEOUT_MS);
  };
  const clearIdleTimer = () => {
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
  };

  resetIdleTimer();

  let response: Response;
  try {
    response = await fetch('/api/chat/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: payloadMessages,
      }),
      signal: internalController.signal,
    });
  } catch (err) {
    clearIdleTimer();
    signal.removeEventListener('abort', onCallerAbort);
    if (signal.aborted) return;
    onError({
      code: timedOut ? 'MODEL_UNAVAILABLE' : 'NETWORK_ERROR',
      message: timedOut
        ? 'NEXUS AI took too long to start responding. Please retry.'
        : err instanceof Error && err.message
        ? `Network failure connecting to NEXUS AI: ${err.message}`
        : 'Network failure connecting to NEXUS AI. Check your connection and retry.',
    });
    return;
  }

  if (!response.ok) {
    clearIdleTimer();
    signal.removeEventListener('abort', onCallerAbort);
    try {
      const errJson = (await response.json()) as {
        error?: string;
        code?: ChatErrorCode;
        allModelsFailed?: boolean;
      };
      onError({
        message: errJson.error || `Server error (${response.status})`,
        code: errJson.code || (response.status === 400 ? 'INVALID_REQUEST' : 'API_ERROR'),
        allModelsFailed: errJson.allModelsFailed,
      });
    } catch {
      onError({
        code: 'API_ERROR',
        message: `Server returned status ${response.status}.`,
      });
    }
    return;
  }

  if (!response.body) {
    clearIdleTimer();
    signal.removeEventListener('abort', onCallerAbort);
    onError({
      code: 'NETWORK_ERROR',
      message: 'Empty response stream received from server.',
    });
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let receivedAnyChunk = false;

  const processEventBlock = (rawEvent: string): 'continue' | 'finished' => {
    const line = rawEvent
      .split('\n')
      .find((l) => l.startsWith('data: '));
    if (!line) return 'continue';

    try {
      const parsed = JSON.parse(line.slice(6)) as {
        type: 'chunk' | 'done' | 'error';
        text?: string;
        message?: string;
        code?: ChatErrorCode;
        allModelsFailed?: boolean;
        retryAfterSeconds?: number;
      };

      if (parsed.type === 'chunk' && parsed.text) {
        receivedAnyChunk = true;
        onChunk(parsed.text);
      } else if (parsed.type === 'error') {
        onError({
          message: parsed.message || 'Streaming error occurred.',
          code: parsed.code || 'API_ERROR',
          allModelsFailed: parsed.allModelsFailed,
          retryAfterSeconds: parsed.retryAfterSeconds,
        });
        return 'finished';
      } else if (parsed.type === 'done') {
        onDone();
        return 'finished';
      }
    } catch {
      // Ignore malformed SSE fragment
    }
    return 'continue';
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      resetIdleTimer();
      buffer += decoder.decode(value, { stream: true });

      const events = buffer.split('\n\n');
      buffer = events.pop() || '';

      for (const rawEvent of events) {
        if (processEventBlock(rawEvent) === 'finished') {
          clearIdleTimer();
          signal.removeEventListener('abort', onCallerAbort);
          await reader.cancel().catch(() => {});
          return;
        }
      }
    }

    clearIdleTimer();
    signal.removeEventListener('abort', onCallerAbort);

    if (buffer.trim()) {
      if (processEventBlock(buffer) === 'finished') {
        return;
      }
    }

    if (!receivedAnyChunk) {
      onError({
        code: 'NETWORK_ERROR',
        message: 'Connection closed before a response was received. Please retry.',
      });
      return;
    }

    onDone();
  } catch (err) {
    clearIdleTimer();
    signal.removeEventListener('abort', onCallerAbort);
    await reader.cancel().catch(() => {});
    if (signal.aborted) return;
    onError({
      code: timedOut ? 'MODEL_UNAVAILABLE' : 'NETWORK_ERROR',
      message: timedOut
        ? 'Response stream timed out before completing. Please retry.'
        : err instanceof Error && err.message
        ? `Stream interrupted: ${err.message}`
        : 'Connection interrupted while streaming response.',
    });
  }
}

interface StructuredWorkspaceResponse {
  structured: {
    name: string;
    description: string;
    category: string;
    rationale: string;
    tasks?: { title: string; priority?: string; stage?: string }[];
    checklistItems?: string[];
    milestones?: { title: string; phase?: string; date?: string }[];
    notesSummary?: string;
    includeBudget?: boolean;
    budgetCap?: number;
    budgetItems?: { item: string; category?: string; amount?: number }[];
  };
}

const VALID_CATEGORIES = new Set<WorkspaceCategory>([
  'Productivity',
  'Education',
  'Business',
  'Personal',
  'Research',
  'Creative',
  'Planning',
]);

export async function synthesizeWorkspacePlanFromChat(
  title: string,
  messages: ChatMessage[]
): Promise<WorkspacePlan> {
  const validMessages = messages
    .filter((m) => m.status !== 'error' && m.content.trim().length > 0)
    .map((m) => ({ role: m.role, content: m.content }));

  const response = await fetch('/api/chat/to-workspace', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title,
      messages: validMessages,
    }),
  });

  if (!response.ok) {
    const errJson = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(errJson.error || 'Failed to synthesize workspace from conversation.');
  }

  const { structured } = (await response.json()) as StructuredWorkspaceResponse;

  const category: WorkspaceCategory = VALID_CATEGORIES.has(structured.category as WorkspaceCategory)
    ? (structured.category as WorkspaceCategory)
    : 'Productivity';

  const widgets: WorkspacePlan['widgets'] = [];

  if (structured.tasks && structured.tasks.length > 0) {
    widgets.push({
      type: 'task_board',
      title: 'Action Board',
      config: { span: 'full' },
      order: widgets.length,
      data: {
        columns: [
          { id: 'c_todo', title: 'To Do' },
          { id: 'c_prog', title: 'In Progress' },
          { id: 'c_done', title: 'Done' },
        ],
        tasks: structured.tasks.map((t) => ({
          id: createId('tsk'),
          columnId: 'c_todo',
          title: t.title,
          priority:
            t.priority === 'high' || t.priority === 'low' ? t.priority : 'medium',
        })),
      },
    });
  }

  if (structured.milestones && structured.milestones.length > 0) {
    widgets.push({
      type: 'timeline',
      title: 'Key Milestones',
      config: { span: 'half' },
      order: widgets.length,
      data: {
        milestones: structured.milestones.map((m, idx) => ({
          id: createId('ms'),
          title: m.title,
          phase: m.phase || `Phase ${idx + 1}`,
          date: m.date || '2026-12-15',
          progress: 0,
          status: 'planned',
        })),
      },
    });
  }

  if (structured.checklistItems && structured.checklistItems.length > 0) {
    widgets.push({
      type: 'checklist',
      title: 'Execution Checklist',
      config: { span: 'half' },
      order: widgets.length,
      data: {
        items: structured.checklistItems.map((text) => ({
          id: createId('chk'),
          text,
          completed: false,
        })),
      },
    });
  }

  if (structured.includeBudget && structured.budgetItems && structured.budgetItems.length > 0) {
    widgets.push({
      type: 'budget',
      title: 'Estimated Budget',
      config: { span: 'half' },
      order: widgets.length,
      data: {
        currency: '$',
        totalBudget: structured.budgetCap || 5000,
        entries: structured.budgetItems.map((b) => ({
          id: createId('bd'),
          item: b.item,
          category: b.category || 'General',
          amount: Number(b.amount) || 0,
          status: 'planned',
        })),
      },
    });
  }

  widgets.push({
    type: 'notes',
    title: 'Conversation Synthesis',
    config: { span: 'half' },
    order: widgets.length,
    data: {
      lastSavedAt: new Date().toISOString(),
      content: structured.notesSummary || 'Synthesized from NEXUS AI conversation.',
    },
  });

  return {
    name: structured.name || title || 'Workspace from Chat',
    description: structured.description || 'Structured workspace created from chat conversation.',
    type: 'project',
    category,
    previewKind: 'adaptive',
    rationale: structured.rationale || 'Structured from your conversation context.',
    widgets,
  };
}
