import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchChatStatus, streamChatResponse } from '../../services/chat/chatService';
import { useChatStore } from '../../store/useChatStore';
import type { ChatAttachment, ChatProviderStatus } from '../types/chat';

export function useChatStream() {
  const [status, setStatus] = useState<ChatProviderStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const abortControllersRef = useRef<Record<string, AbortController>>({});

  const loadStatus = useCallback(async (forceRefresh = false) => {
    setStatusLoading(true);
    try {
      const res = await fetchChatStatus(forceRefresh);
      setStatus(res);
    } catch {
      setStatus({
        configured: false,
        keyValid: false,
        ready: false,
        errorCode: 'NETWORK_ERROR',
        statusMessage: 'Unable to reach the NEXUS AI backend service.',
      });
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus(false);
  }, [loadStatus]);

  const stopGeneration = useCallback((conversationId: string) => {
    const controller = abortControllersRef.current[conversationId];
    if (controller) {
      controller.abort();
      delete abortControllersRef.current[conversationId];
    }
    const conv = useChatStore.getState().conversations.find((c) => c.id === conversationId);
    const streamingMsg = conv?.messages.find((m) => m.status === 'streaming');
    if (streamingMsg) {
      useChatStore
        .getState()
        .finalizeAssistantMessage(conversationId, streamingMsg.id, 'stopped');
    } else {
      useChatStore.getState().setStreaming(conversationId, false);
    }
  }, []);

  const runCompletion = useCallback(async (conversationId: string) => {
    const state = useChatStore.getState();
    if (state.streamingByConvId[conversationId]) return;

    const conv = state.conversations.find((c) => c.id === conversationId);
    if (!conv || conv.messages.length === 0) return;

    const controller = new AbortController();
    abortControllersRef.current[conversationId] = controller;

    // Only keep valid completed/stopped/user turns when rebuilding context
    const historySnapshot = conv.messages.filter(
      (m) => m.status !== 'error' && m.status !== 'streaming'
    );
    const assistantMsgId = state.startAssistantMessage(conversationId);

    await streamChatResponse({
      messages: historySnapshot,
      signal: controller.signal,
      onChunk: (chunk) => {
        useChatStore.getState().appendAssistantChunk(conversationId, assistantMsgId, chunk);
      },
      onDone: () => {
        delete abortControllersRef.current[conversationId];
        useChatStore.getState().finalizeAssistantMessage(conversationId, assistantMsgId, 'complete');
      },
      onError: (errorInfo) => {
        delete abortControllersRef.current[conversationId];
        useChatStore.getState().setAssistantError(conversationId, assistantMsgId, errorInfo);
      },
    });
  }, []);

  const sendUserPrompt = useCallback(
    async (conversationId: string, content: string, attachments?: ChatAttachment[]) => {
      if (useChatStore.getState().streamingByConvId[conversationId]) return;
      const cleanAttachments = attachments?.filter((a) => a.kind !== 'unsupported');
      useChatStore.getState().addUserMessage(conversationId, content, cleanAttachments);
      await runCompletion(conversationId);
    },
    [runCompletion]
  );

  const regenerateAssistantMessage = useCallback(
    async (conversationId: string, assistantMessageId: string) => {
      if (useChatStore.getState().streamingByConvId[conversationId]) return;
      useChatStore.getState().truncateAfterMessage(conversationId, assistantMessageId, true);
      await runCompletion(conversationId);
    },
    [runCompletion]
  );

  return {
    providerStatus: status,
    statusLoading,
    refreshStatus: () => loadStatus(true),
    sendUserPrompt,
    stopGeneration,
    regenerateAssistantMessage,
  };
}
