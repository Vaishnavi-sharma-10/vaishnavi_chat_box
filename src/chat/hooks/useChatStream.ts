import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchChatStatus, streamChatResponse } from '../../services/chat/chatService';
import { useChatStore } from '../../store/useChatStore';
import type { ChatAttachment, ChatProviderStatus } from '../types/chat';

export function useChatStream() {
  const [status, setStatus] = useState<ChatProviderStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const abortControllersRef = useRef<Record<string, AbortController>>({});
  const inFlightConvRef = useRef<Set<string>>(new Set());
  const pendingChunkBuffersRef = useRef<Record<string, string>>({});
  const rafHandlesRef = useRef<Record<string, number>>({});

  const flushBufferedChunks = useCallback(
    (conversationId: string, assistantMsgId: string) => {
      const rafId = rafHandlesRef.current[conversationId];
      if (rafId !== undefined) {
        cancelAnimationFrame(rafId);
        delete rafHandlesRef.current[conversationId];
      }
      const buffered = pendingChunkBuffersRef.current[conversationId];
      if (buffered) {
        delete pendingChunkBuffersRef.current[conversationId];
        useChatStore
          .getState()
          .appendAssistantChunk(conversationId, assistantMsgId, buffered);
      }
    },
    []
  );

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

  const stopGeneration = useCallback(
    (conversationId: string) => {
      const controller = abortControllersRef.current[conversationId];
      if (controller) {
        controller.abort();
        delete abortControllersRef.current[conversationId];
      }
      inFlightConvRef.current.delete(conversationId);

      const conv = useChatStore
        .getState()
        .conversations.find((c) => c.id === conversationId);
      const streamingMsg = conv?.messages.find((m) => m.status === 'streaming');
      if (streamingMsg) {
        flushBufferedChunks(conversationId, streamingMsg.id);
        useChatStore
          .getState()
          .finalizeAssistantMessage(conversationId, streamingMsg.id, 'stopped');
      } else {
        delete pendingChunkBuffersRef.current[conversationId];
        useChatStore.getState().setStreaming(conversationId, false);
      }
    },
    [flushBufferedChunks]
  );

  const runCompletion = useCallback(
    async (conversationId: string) => {
      const state = useChatStore.getState();
      if (
        state.streamingByConvId[conversationId] ||
        inFlightConvRef.current.has(conversationId)
      ) {
        return;
      }

      const conv = state.conversations.find((c) => c.id === conversationId);
      if (!conv || conv.messages.length === 0) return;

      inFlightConvRef.current.add(conversationId);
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
          pendingChunkBuffersRef.current[conversationId] =
            (pendingChunkBuffersRef.current[conversationId] || '') + chunk;

          if (rafHandlesRef.current[conversationId] === undefined) {
            rafHandlesRef.current[conversationId] = requestAnimationFrame(() => {
              flushBufferedChunks(conversationId, assistantMsgId);
            });
          }
        },
        onDone: () => {
          delete abortControllersRef.current[conversationId];
          inFlightConvRef.current.delete(conversationId);
          flushBufferedChunks(conversationId, assistantMsgId);
          useChatStore
            .getState()
            .finalizeAssistantMessage(conversationId, assistantMsgId, 'complete');
        },
        onError: (errorInfo) => {
          delete abortControllersRef.current[conversationId];
          inFlightConvRef.current.delete(conversationId);
          flushBufferedChunks(conversationId, assistantMsgId);
          useChatStore
            .getState()
            .setAssistantError(conversationId, assistantMsgId, errorInfo);
        },
      });
    },
    [flushBufferedChunks]
  );

  const sendUserPrompt = useCallback(
    async (conversationId: string, content: string, attachments?: ChatAttachment[]) => {
      if (
        useChatStore.getState().streamingByConvId[conversationId] ||
        inFlightConvRef.current.has(conversationId)
      ) {
        return;
      }
      const cleanAttachments = attachments?.filter((a) => a.kind !== 'unsupported');
      useChatStore.getState().addUserMessage(conversationId, content, cleanAttachments);
      await runCompletion(conversationId);
    },
    [runCompletion]
  );

  const regenerateAssistantMessage = useCallback(
    async (conversationId: string, assistantMessageId: string) => {
      if (
        useChatStore.getState().streamingByConvId[conversationId] ||
        inFlightConvRef.current.has(conversationId)
      ) {
        return;
      }
      useChatStore
        .getState()
        .truncateAfterMessage(conversationId, assistantMessageId, true);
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
