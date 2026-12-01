import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Layers,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useChatStore } from '../../store/useChatStore';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useChatStream } from '../hooks/useChatStream';
import { useVoiceConversation } from '../hooks/useVoiceConversation';
import { ChatWelcome } from '../components/ChatWelcome';
import { ChatMessageBubble } from '../components/ChatMessageBubble';
import { ChatComposer } from '../components/ChatComposer';
import { VoiceModeBar } from '../components/VoiceModeBar';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { synthesizeWorkspacePlanFromChat } from '../../services/chat/chatService';
import { aiService } from '../../services/ai';
import type { ChatAttachment } from '../types/chat';

export function ChatPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const {
    conversations,
    streamingByConvId,
    createConversation,
    renameConversation,
    deleteConversation,
  } = useChatStore();

  const { createWorkspaceFromPlan } = useWorkspaceStore();
  const { settings } = useSettingsStore();

  const {
    providerStatus,
    statusLoading,
    refreshStatus,
    sendUserPrompt,
    stopGeneration,
    regenerateAssistantMessage,
  } = useChatStream();

  // Active conversation or draft state when at /chat
  const activeConversation = useMemo(
    () => (id ? conversations.find((c) => c.id === id) : undefined),
    [conversations, id]
  );

  const [composerText, setComposerText] = useState('');
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const [convertingToWorkspace, setConvertingToWorkspace] = useState(false);
  const [convertError, setConvertError] = useState<string | null>(null);

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const sendingGuardRef = useRef(false);

  const isStreaming = activeConversation ? Boolean(streamingByConvId[activeConversation.id]) : false;

  // Scroll cleanly on new messages, and only follow stream if user is near the bottom
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    if (distanceFromBottom < 220 || activeConversation?.messages.length === 1) {
      messagesEndRef.current?.scrollIntoView({ behavior: isStreaming ? 'auto' : 'smooth' });
    }
  }, [
    activeConversation?.messages.length,
    activeConversation?.messages[activeConversation.messages.length - 1]?.content,
    isStreaming,
  ]);

  useEffect(() => {
    setEditingTitle(false);
  }, [id]);

  const handleSend = useCallback(
    async (overrideText?: string) => {
      if (sendingGuardRef.current || isStreaming) return;
      const textToSend = (overrideText ?? composerText).trim();
      const validAtts = overrideText ? [] : attachments.filter((a) => a.kind !== 'unsupported');
      if (!textToSend && validAtts.length === 0) return;

      sendingGuardRef.current = true;
      try {
        let targetConv = activeConversation;
        if (!targetConv) {
          targetConv = createConversation();
          navigate(`/chat/${targetConv.id}`, { replace: true });
        }

        if (!overrideText) {
          setComposerText('');
          setAttachments([]);
        }

        await sendUserPrompt(targetConv.id, textToSend, validAtts);
      } finally {
        sendingGuardRef.current = false;
      }
    },
    [
      activeConversation,
      attachments,
      composerText,
      createConversation,
      isStreaming,
      navigate,
      sendUserPrompt,
    ]
  );

  const voiceConv = useVoiceConversation({
    conversationId: activeConversation?.id,
    messages: activeConversation?.messages ?? [],
    isStreaming,
    onSendMessage: handleSend,
    onStopGeneration: stopGeneration,
  });

  const handleNewChat = () => {
    const conv = createConversation();
    setComposerText('');
    setAttachments([]);
    navigate(`/chat/${conv.id}`);
  };

  const handleCommitTitle = () => {
    setEditingTitle(false);
    if (activeConversation && titleDraft.trim()) {
      renameConversation(activeConversation.id, titleDraft.trim());
    }
  };

  const handleDeleteConversation = () => {
    if (!activeConversation) return;
    deleteConversation(activeConversation.id);
    navigate('/');
  };

  const handleTurnIntoWorkspace = useCallback(async () => {
    if (!activeConversation || activeConversation.messages.length === 0) return;
    setConvertError(null);
    setConvertingToWorkspace(true);
    try {
      const plan = await synthesizeWorkspacePlanFromChat(
        activeConversation.title,
        activeConversation.messages
      );
      const ws = createWorkspaceFromPlan(plan, activeConversation.title);
      navigate(`/workspace/${ws.id}`);
    } catch (err) {
      const rawMsg =
        err instanceof Error
          ? err.message
          : 'Unable to synthesize a workspace from this conversation.';
      setConvertError(rawMsg.replace(/gemini/gi, 'NEXUS AI'));
    } finally {
      setConvertingToWorkspace(false);
    }
  }, [activeConversation, createWorkspaceFromPlan, navigate]);

  const handleRegenerateMessage = useCallback(
    (msgId: string) => {
      if (!activeConversation) return;
      void regenerateAssistantMessage(activeConversation.id, msgId);
    },
    [activeConversation, regenerateAssistantMessage]
  );

  const handleFallbackLocalWorkspace = async () => {
    if (!activeConversation) return;
    setConvertError(null);
    setConvertingToWorkspace(true);
    try {
      const firstUser =
        activeConversation.messages.find((m) => m.role === 'user')?.content ||
        activeConversation.title;
      const transcriptNotes = activeConversation.messages
        .slice(-6)
        .map((m) => `${m.role === 'user' ? 'User' : 'AI'}: ${m.content.slice(0, 600)}`)
        .join('\n\n');
      const plan = await aiService.planWorkspaceFromPrompt({
        prompt: firstUser,
        mode: 'structured_plan',
        attachedContext: transcriptNotes,
      });
      const ws = createWorkspaceFromPlan(plan, firstUser);
      navigate(`/workspace/${ws.id}`);
    } finally {
      setConvertingToWorkspace(false);
    }
  };

  const lastAssistantId = useMemo(() => {
    if (!activeConversation) return null;
    for (let i = activeConversation.messages.length - 1; i >= 0; i--) {
      if (activeConversation.messages[i].role === 'assistant') {
        return activeConversation.messages[i].id;
      }
    }
    return null;
  }, [activeConversation]);

  // Handle deleted/missing :id route cleanly
  if (id && !activeConversation) {
    return (
      <div className="mx-auto max-w-lg px-6 py-20 text-center space-y-4">
        <h1 className="text-xl font-semibold text-ink">Conversation not found</h1>
        <p className="text-sm text-ink-muted">
          This conversation may have been deleted or cleared from local storage.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="rounded-lg bg-accent-deep px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
        >
          Start New Chat
        </button>
      </div>
    );
  }

  const showProviderNotice =
    !statusLoading &&
    providerStatus &&
    !providerStatus.ready;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="flex flex-col h-[calc(100vh-3.5rem)]"
    >
      {/* Clean Conversation Header */}
      <div className="border-b border-line bg-surface-dim/60 px-4 sm:px-6 py-3 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {activeConversation && editingTitle ? (
            <div className="flex items-center gap-1.5 max-w-sm flex-1">
              <input
                autoFocus
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={handleCommitTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCommitTitle();
                  if (e.key === 'Escape') setEditingTitle(false);
                }}
                className="w-full rounded-md border border-accent bg-surface px-2.5 py-1 text-sm font-semibold text-ink focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCommitTitle}
                aria-label="Save conversation title"
                className="rounded p-1 text-accent hover:bg-surface-high"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="group/title flex items-center gap-1.5 min-w-0">
              <h1 className="text-sm sm:text-base font-semibold text-ink truncate">
                {activeConversation ? activeConversation.title : 'New Conversation'}
              </h1>
              {activeConversation && (
                <button
                  type="button"
                  onClick={() => {
                    setTitleDraft(activeConversation.title);
                    setEditingTitle(true);
                  }}
                  aria-label="Rename conversation"
                  className="rounded p-1 text-ink-subtle opacity-70 hover:opacity-100 hover:bg-surface-high hover:text-ink transition-all shrink-0"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Conversation Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {activeConversation && activeConversation.messages.length > 0 && (
            <button
              type="button"
              disabled={convertingToWorkspace || isStreaming}
              onClick={handleTurnIntoWorkspace}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-accent hover:border-accent/60 hover:bg-surface-high disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {convertingToWorkspace ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Layers className="h-3.5 w-3.5" />
              )}
              <span>Turn into Workspace</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent-deep px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Chat</span>
          </button>

          {activeConversation && (
            <button
              type="button"
              onClick={() => {
                if (settings.general.confirmBeforeDelete) {
                  setConfirmDeleteOpen(true);
                } else {
                  handleDeleteConversation();
                }
              }}
              aria-label="Delete conversation"
              title="Delete conversation"
              className="rounded-lg border border-line bg-surface p-1.5 text-ink-subtle hover:border-danger/50 hover:text-danger transition-colors"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Provider Configuration Notice (NEXUS AI branding only) */}
      {showProviderNotice && providerStatus && (
        <div className="border-b border-warning/35 bg-warning/10 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 text-xs text-ink shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertCircle className="h-4 w-4 text-warning shrink-0" />
            <span>
              {providerStatus.errorCode === 'NETWORK_ERROR'
                ? 'Unable to reach the NEXUS AI backend service. Check your connection and try again.'
                : !providerStatus.configured
                ? 'NEXUS AI is not configured on the server yet. Add your API secret in Settings > Secrets to start chatting.'
                : 'NEXUS AI could not be verified right now. Check your configuration in Settings > Secrets and try again.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void refreshStatus()}
            className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink hover:bg-surface-high shrink-0"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Re-check</span>
          </button>
        </div>
      )}

      {/* Fluid Conversation Viewport */}
      <div ref={messagesContainerRef} className="flex-1 overflow-y-auto px-4 sm:px-6 py-8">
        <div className="mx-auto max-w-3xl space-y-8">
          {!activeConversation || activeConversation.messages.length === 0 ? (
            <ChatWelcome onSelectPrompt={(prompt) => void handleSend(prompt)} />
          ) : (
            activeConversation.messages.map((msg) => (
              <ChatMessageBubble
                key={msg.id}
                message={msg}
                isLastAssistant={msg.id === lastAssistantId}
                isStreamingAny={isStreaming}
                isSpeakingThis={voiceConv.speakingMessageId === msg.id}
                ttsSupported={voiceConv.speechSynthesisSupported}
                onRegenerate={handleRegenerateMessage}
                onToggleSpeak={voiceConv.replayMessage}
                onTurnIntoWorkspace={handleTurnIntoWorkspace}
              />
            ))
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Composer Dock */}
      <div className="border-t border-line/60 bg-canvas/95 backdrop-blur-md px-4 sm:px-6 py-4 shrink-0">
        <div className="mx-auto max-w-3xl">
          {voiceConv.voiceModeActive ? (
            <VoiceModeBar
              voiceState={voiceConv.voiceState}
              isListening={voiceConv.isListening}
              isSpeaking={voiceConv.isSpeaking}
              isStreaming={isStreaming}
              liveTranscript={voiceConv.liveTranscript}
              manualDraft={voiceConv.manualDraft}
              onManualDraftChange={voiceConv.setManualDraft}
              voiceError={voiceConv.voiceError}
              onDismissError={voiceConv.dismissError}
              language={voiceConv.language}
              currentLanguageOption={voiceConv.currentLanguageOption}
              availableVoices={voiceConv.availableVoices}
              speechRecognitionSupported={voiceConv.speechRecognitionSupported}
              speechSynthesisSupported={voiceConv.speechSynthesisSupported}
              onToggleMic={voiceConv.toggleMic}
              onInterruptAndStop={voiceConv.interruptAndStop}
              onSubmitManualDraft={voiceConv.submitManualDraft}
              onChangeLanguage={voiceConv.changeLanguage}
              onToggleMute={voiceConv.toggleMute}
              onExitVoiceMode={voiceConv.exitVoiceMode}
            />
          ) : (
            <ChatComposer
              value={composerText}
              onChange={setComposerText}
              attachments={attachments}
              onAttachmentsChange={setAttachments}
              isStreaming={isStreaming}
              onSend={() => handleSend()}
              onStop={() => {
                if (activeConversation) stopGeneration(activeConversation.id);
              }}
              onEnterVoiceMode={voiceConv.enterVoiceMode}
            />
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDeleteConversation}
        title="Delete Conversation"
        message={
          activeConversation
            ? `Delete "${activeConversation.title}" and all messages in this thread?`
            : ''
        }
        confirmLabel="Delete Chat"
        destructive
      />

      <Modal
        open={Boolean(convertError)}
        onClose={() => setConvertError(null)}
        title="Workspace Synthesis Unavailable"
        subtitle="Unable to synthesize a workspace from this conversation right now."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-xs text-ink-muted leading-relaxed">{convertError}</p>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setConvertError(null)}
              className="rounded-lg border border-line bg-surface-high px-3.5 py-2 text-xs font-medium text-ink"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleFallbackLocalWorkspace}
              className="rounded-lg bg-accent-deep px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              Create Using Local Planner Instead
            </button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
}
