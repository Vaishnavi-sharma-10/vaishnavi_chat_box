import { create } from 'zustand';
import type {
  ChatAttachment,
  ChatErrorInfo,
  ChatMessage,
  Conversation,
} from '../chat/types/chat';
import { createId } from '../utils/id';
import { useSettingsStore } from './useSettingsStore';

const CHAT_STORAGE_KEY = 'nexus_chats_v1';

function sanitizeAttachmentsForStorage(attachments?: ChatAttachment[]): ChatAttachment[] | undefined {
  if (!attachments || attachments.length === 0) return undefined;
  return attachments.map((a) => ({
    id: a.id,
    name: a.name,
    mimeType: a.mimeType,
    size: a.size,
    kind: a.kind,
    unsupportedReason: a.unsupportedReason,
    data: a.kind === 'text' && a.data ? a.data.slice(0, 4000) : undefined,
  }));
}

function loadInitialConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Conversation[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistConversations(conversations: Conversation[]) {
  const persistEnabled = useSettingsStore.getState().settings.privacy.persistLocally;
  if (!persistEnabled) return;
  try {
    const lightweight = conversations.map((conv) => ({
      ...conv,
      messages: conv.messages.map((m) => ({
        ...m,
        status: m.status === 'streaming' ? ('stopped' as const) : m.status,
        attachments: sanitizeAttachmentsForStorage(m.attachments),
      })),
    }));
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(lightweight));
  } catch {
    // Ignore localStorage quota overflow
  }
}

function deriveTitleFromPrompt(content: string): string {
  const cleaned = content.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'New Conversation';
  return cleaned.length > 46 ? `${cleaned.slice(0, 46).trim()}…` : cleaned;
}

interface ChatState {
  conversations: Conversation[];
  streamingByConvId: Record<string, boolean>;
  createConversation: () => Conversation;
  renameConversation: (id: string, title: string) => void;
  deleteConversation: (id: string) => void;
  addUserMessage: (
    conversationId: string,
    content: string,
    attachments?: ChatAttachment[]
  ) => ChatMessage;
  startAssistantMessage: (conversationId: string) => string;
  appendAssistantChunk: (conversationId: string, messageId: string, chunkText: string) => void;
  finalizeAssistantMessage: (
    conversationId: string,
    messageId: string,
    status: 'complete' | 'stopped'
  ) => void;
  setAssistantError: (
    conversationId: string,
    messageId: string,
    errorInfo: ChatErrorInfo
  ) => void;
  truncateAfterMessage: (conversationId: string, messageId: string, includeTarget: boolean) => void;
  setStreaming: (conversationId: string, streaming: boolean) => void;
  clearAllConversations: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: loadInitialConversations(),
  streamingByConvId: {},

  createConversation: () => {
    const now = new Date().toISOString();
    const conv: Conversation = {
      id: createId('chat'),
      title: 'New Conversation',
      createdAt: now,
      updatedAt: now,
      messages: [],
    };
    const next = [conv, ...get().conversations];
    persistConversations(next);
    set({ conversations: next });
    return conv;
  },

  renameConversation: (id, title) => {
    const next = get().conversations.map((c) =>
      c.id === id
        ? { ...c, title: title.trim() || c.title, updatedAt: new Date().toISOString() }
        : c
    );
    persistConversations(next);
    set({ conversations: next });
  },

  deleteConversation: (id) => {
    const next = get().conversations.filter((c) => c.id !== id);
    persistConversations(next);
    set({ conversations: next });
  },

  addUserMessage: (conversationId, content, attachments) => {
    const now = new Date().toISOString();
    const msg: ChatMessage = {
      id: createId('cmsg'),
      role: 'user',
      content,
      createdAt: now,
      attachments,
      status: 'complete',
    };

    const next = get().conversations.map((c) => {
      if (c.id !== conversationId) return c;
      const isFirstMessage = c.messages.length === 0;
      const nextTitle =
        isFirstMessage && c.title === 'New Conversation'
          ? deriveTitleFromPrompt(content || attachments?.[0]?.name || 'New Conversation')
          : c.title;
      return {
        ...c,
        title: nextTitle,
        updatedAt: now,
        messages: [...c.messages, msg],
      };
    });

    persistConversations(next);
    set({ conversations: next });
    return msg;
  },

  startAssistantMessage: (conversationId) => {
    const now = new Date().toISOString();
    const msgId = createId('cmsg');
    const msg: ChatMessage = {
      id: msgId,
      role: 'assistant',
      content: '',
      createdAt: now,
      status: 'streaming',
    };

    const next = get().conversations.map((c) =>
      c.id === conversationId
        ? { ...c, updatedAt: now, messages: [...c.messages, msg] }
        : c
    );

    set({
      conversations: next,
      streamingByConvId: { ...get().streamingByConvId, [conversationId]: true },
    });
    return msgId;
  },

  appendAssistantChunk: (conversationId, messageId, chunkText) => {
    set((state) => ({
      conversations: state.conversations.map((c) => {
        if (c.id !== conversationId) return c;
        return {
          ...c,
          messages: c.messages.map((m) =>
            m.id === messageId ? { ...m, content: m.content + chunkText } : m
          ),
        };
      }),
    }));
  },

  finalizeAssistantMessage: (conversationId, messageId, status) => {
    const now = new Date().toISOString();
    const next = get().conversations.map((c) => {
      if (c.id !== conversationId) return c;
      return {
        ...c,
        updatedAt: now,
        messages: c.messages.map((m) =>
          m.id === messageId ? { ...m, status } : m
        ),
      };
    });

    persistConversations(next);
    set({
      conversations: next,
      streamingByConvId: { ...get().streamingByConvId, [conversationId]: false },
    });
  },

  setAssistantError: (conversationId, messageId, errorInfo) => {
    const now = new Date().toISOString();
    const next = get().conversations.map((c) => {
      if (c.id !== conversationId) return c;
      return {
        ...c,
        updatedAt: now,
        messages: c.messages.map((m) =>
          m.id === messageId
            ? {
                ...m,
                status: 'error' as const,
                error: errorInfo.message,
                errorCode: errorInfo.code,
                allModelsFailed: errorInfo.allModelsFailed,
                retryAfterSeconds: errorInfo.retryAfterSeconds,
              }
            : m
        ),
      };
    });

    persistConversations(next);
    set({
      conversations: next,
      streamingByConvId: { ...get().streamingByConvId, [conversationId]: false },
    });
  },

  truncateAfterMessage: (conversationId, messageId, includeTarget) => {
    const next = get().conversations.map((c) => {
      if (c.id !== conversationId) return c;
      const idx = c.messages.findIndex((m) => m.id === messageId);
      if (idx === -1) return c;
      const sliceEnd = includeTarget ? idx : idx + 1;
      return {
        ...c,
        updatedAt: new Date().toISOString(),
        messages: c.messages.slice(0, sliceEnd),
      };
    });
    persistConversations(next);
    set({ conversations: next });
  },

  setStreaming: (conversationId, streaming) => {
    set((state) => ({
      streamingByConvId: { ...state.streamingByConvId, [conversationId]: streaming },
    }));
  },

  clearAllConversations: () => {
    try {
      localStorage.removeItem(CHAT_STORAGE_KEY);
    } catch {
      // Ignore
    }
    set({ conversations: [], streamingByConvId: {} });
  },
}));
