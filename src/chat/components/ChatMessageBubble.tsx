import { memo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  FileText,
  KeyRound,
  Layers,
  Loader2,
  RefreshCw,
  ServerCrash,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { NexusLogo } from '../../components/ui/NexusLogo';
import type { ChatErrorCode, ChatMessage } from '../types/chat';
import { MarkdownRenderer } from './MarkdownRenderer';
import { formatRelativeTime } from '../../utils/format';

interface ChatMessageBubbleProps {
  message: ChatMessage;
  isLastAssistant: boolean;
  isStreamingAny: boolean;
  isSpeakingThis?: boolean;
  ttsSupported?: boolean;
  onRegenerate: (messageId: string) => void;
  onToggleSpeak?: (messageId: string, content: string) => void;
  onTurnIntoWorkspace?: () => void;
}

function getErrorHeading(code?: ChatErrorCode): string {
  switch (code) {
    case 'API_KEY_MISSING':
      return 'NEXUS AI Not Configured';
    case 'API_KEY_INVALID':
      return 'NEXUS AI Authentication Failed';
    case 'MODEL_UNAVAILABLE':
      return 'NEXUS AI Temporarily Busy';
    case 'RATE_LIMITED':
      return 'Rate Limit Reached';
    case 'UNSUPPORTED_MODEL':
      return 'Service Configuration Unavailable';
    case 'NETWORK_ERROR':
      return 'Connection Interrupted';
    case 'INVALID_REQUEST':
      return 'Request Could Not Be Processed';
    default:
      return 'Response Generation Failed';
  }
}

function getCleanErrorDescription(message: ChatMessage): string {
  switch (message.errorCode) {
    case 'API_KEY_MISSING':
      return 'NEXUS AI requires an active server API key. Configure your secret in Settings > Secrets to continue.';
    case 'API_KEY_INVALID':
      return 'NEXUS AI could not authenticate with the configured server secret. Verify your key in Settings > Secrets.';
    case 'MODEL_UNAVAILABLE':
      return 'NEXUS AI is temporarily experiencing high demand. Please retry in a moment.';
    case 'RATE_LIMITED':
      return message.retryAfterSeconds
        ? `Rate limit reached. Please wait about ${message.retryAfterSeconds}s before retrying.`
        : 'Rate limit or quota reached. Wait a moment before retrying.';
    case 'UNSUPPORTED_MODEL':
      return 'The current AI configuration is unavailable. Please retry or check Settings > Secrets.';
    case 'NETWORK_ERROR':
      return 'Connection to NEXUS AI was interrupted. Check your network and retry.';
    case 'INVALID_REQUEST':
      return (message.error || 'The message payload could not be processed.')
        .replace(/gemini/gi, 'NEXUS AI');
    default:
      return 'NEXUS AI encountered an unexpected issue while generating this response. Please retry.';
  }
}

function getErrorIcon(code?: ChatErrorCode) {
  switch (code) {
    case 'API_KEY_MISSING':
    case 'API_KEY_INVALID':
      return KeyRound;
    case 'NETWORK_ERROR':
      return WifiOff;
    case 'MODEL_UNAVAILABLE':
      return ServerCrash;
    default:
      return AlertTriangle;
  }
}

export const ChatMessageBubble = memo(function ChatMessageBubble({
  message,
  isLastAssistant,
  isStreamingAny,
  isSpeakingThis = false,
  ttsSupported = true,
  onRegenerate,
  onToggleSpeak,
  onTurnIntoWorkspace,
}: ChatMessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permissions error
    }
  };

  if (isUser) {
    return (
      <article className="group flex flex-col items-end gap-2">
        {message.attachments && message.attachments.length > 0 && (
          <div className="flex flex-wrap justify-end gap-2 max-w-[85%] sm:max-w-[75%]">
            {message.attachments.map((att) => (
              <div
                key={att.id}
                className="flex items-center gap-2 rounded-xl border border-line bg-surface px-2.5 py-1.5 text-xs"
              >
                {att.kind === 'image' && att.previewUrl ? (
                  <img
                    src={att.previewUrl}
                    alt={att.name}
                    className="h-9 w-9 rounded-md object-cover"
                  />
                ) : (
                  <FileText className="h-4 w-4 text-accent shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="font-medium text-ink truncate max-w-[180px]">
                    {att.name}
                  </div>
                  <div className="font-mono text-[10px] text-ink-subtle uppercase">
                    {att.kind}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {message.content && (
          <div className="max-w-[85%] sm:max-w-[76%] rounded-2xl rounded-tr-sm border border-line/80 bg-surface-high/85 px-4 py-2.5 text-[15px] leading-[1.6] text-ink whitespace-pre-wrap break-words">
            {message.content}
          </div>
        )}
      </article>
    );
  }

  const ErrorIcon = getErrorIcon(message.errorCode);
  const isKeyIssue =
    message.errorCode === 'API_KEY_MISSING' || message.errorCode === 'API_KEY_INVALID';

  return (
    <article className="group space-y-2.5">
      {/* Fluid NEXUS AI Attribution Row */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <NexusLogo className="h-5 w-5 shrink-0" />
          <span className="text-xs font-semibold tracking-tight text-ink">
            NEXUS AI
          </span>
          {message.status === 'streaming' && (
            <span className="text-[11px] text-accent">Responding…</span>
          )}
          {message.status === 'stopped' && (
            <span className="text-[11px] text-ink-subtle">Stopped</span>
          )}
        </div>

        <span className="font-mono text-[11px] text-ink-subtle tabular-nums opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          {formatRelativeTime(message.createdAt)}
        </span>
      </div>

      {/* Unboxed Conversational Body */}
      <div className="pl-7.5 min-w-0">
        {message.status === 'error' ? (
          <div className="rounded-xl border border-danger/30 bg-danger/8 px-4 py-3.5 space-y-3">
            <div className="flex items-start gap-2.5">
              <ErrorIcon className="h-4 w-4 text-danger shrink-0 mt-0.5" />
              <div className="space-y-1 min-w-0">
                <div className="text-xs font-semibold text-ink">
                  {getErrorHeading(message.errorCode)}
                </div>
                <p className="text-xs text-ink-muted leading-relaxed">
                  {getCleanErrorDescription(message)}
                </p>
              </div>
            </div>

            {!isStreamingAny && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onRegenerate(message.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-high transition-colors"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{isKeyIssue ? 'Retry After Updating Secret' : 'Retry'}</span>
                </button>
              </div>
            )}
          </div>
        ) : message.status === 'streaming' && !message.content ? (
          <div className="flex items-center gap-2 py-1 text-xs text-ink-muted">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
            <span>Thinking…</span>
          </div>
        ) : (
          <div>
            <MarkdownRenderer content={message.content} />
            {message.status === 'streaming' && (
              <span
                className="inline-block w-1.5 h-4 ml-1 align-middle bg-accent animate-pulse rounded-xs"
                aria-hidden="true"
              />
            )}
          </div>
        )}

        {/* Quiet Inline Actions */}
        {message.status !== 'streaming' && message.status !== 'error' && message.content && (
          <div
            className={`mt-2.5 flex flex-wrap items-center justify-between gap-2 transition-opacity ${
              isLastAssistant || isSpeakingThis
                ? 'opacity-100'
                : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
            }`}
          >
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-ink-subtle hover:bg-surface-high hover:text-ink transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-ice" />
                    <span className="text-ice">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>

              {onToggleSpeak && ttsSupported && (
                <button
                  type="button"
                  onClick={() => onToggleSpeak(message.id, message.content)}
                  aria-label={isSpeakingThis ? 'Stop speaking response' : 'Listen to response'}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs transition-colors ${
                    isSpeakingThis
                      ? 'bg-accent-soft text-accent font-medium'
                      : 'text-ink-subtle hover:bg-surface-high hover:text-ink'
                  }`}
                >
                  {isSpeakingThis ? (
                    <>
                      <VolumeX className="h-3.5 w-3.5" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Listen</span>
                    </>
                  )}
                </button>
              )}

              {isLastAssistant && !isStreamingAny && (
                <button
                  type="button"
                  onClick={() => onRegenerate(message.id)}
                  className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-ink-subtle hover:bg-surface-high hover:text-ink transition-colors"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Regenerate</span>
                </button>
              )}
            </div>

            {isLastAssistant && onTurnIntoWorkspace && message.content.length > 140 && (
              <button
                type="button"
                onClick={onTurnIntoWorkspace}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-low px-2.5 py-1 text-xs font-medium text-accent hover:border-accent/50 hover:bg-surface-high transition-colors"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Turn into Workspace</span>
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
});
