import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  AudioLines,
  Check,
  ChevronDown,
  FileText,
  Image as ImageIcon,
  Languages,
  Mic,
  MicOff,
  Paperclip,
  Square,
  X,
} from 'lucide-react';
import type { ChatAttachment } from '../types/chat';
import { formatBytes, processSelectedFiles } from '../utils/attachments';
import {
  useVoiceInput,
  VOICE_LANGUAGE_OPTIONS,
  type VoiceLanguageCode,
} from '../hooks/useVoiceInput';

interface ChatComposerProps {
  value: string;
  onChange: (val: string) => void;
  attachments: ChatAttachment[];
  onAttachmentsChange: (next: ChatAttachment[]) => void;
  isStreaming: boolean;
  disabled?: boolean;
  onSend: () => void;
  onStop: () => void;
  onEnterVoiceMode?: () => void;
}

export function ChatComposer({
  value,
  onChange,
  attachments,
  onAttachmentsChange,
  isStreaming,
  disabled,
  onSend,
  onStop,
  onEnterVoiceMode,
}: ChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const langMenuRef = useRef<HTMLDivElement | null>(null);
  const [processingFiles, setProcessingFiles] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  const voice = useVoiceInput({ value, onChange });

  // Auto-grow textarea up to 200px
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);

  // Close language dropdown on outside click or Escape
  useEffect(() => {
    if (!langMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [langMenuOpen]);

  const validAttachments = attachments.filter((a) => a.kind !== 'unsupported');
  const hasUnsupported = attachments.some((a) => a.kind === 'unsupported');
  const canSend = !disabled && (value.trim().length > 0 || validAttachments.length > 0);

  const triggerSend = () => {
    if (voice.isListening) {
      voice.cancelListening();
    }
    onSend();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming && !disabled && (value.trim() || validAttachments.length > 0)) {
        triggerSend();
      }
    }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (voice.isListening) {
      voice.cancelListening();
    }
    onChange(e.target.value);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setProcessingFiles(true);
    try {
      const processed = await processSelectedFiles(e.target.files);
      onAttachmentsChange([...attachments, ...processed]);
    } finally {
      setProcessingFiles(false);
      e.target.value = '';
    }
  };

  const removeAttachment = (id: string) => {
    onAttachmentsChange(attachments.filter((a) => a.id !== id));
  };

  const handleSelectLanguage = (code: VoiceLanguageCode) => {
    setLangMenuOpen(false);
    voice.setLanguage(code);
    if (voice.isListening) {
      voice.startListening(code);
    }
  };

  const handleMicClick = () => {
    setLangMenuOpen(false);
    if (!voice.isSupported) {
      voice.startListening();
      textareaRef.current?.focus();
      return;
    }
    voice.toggleListening();
  };

  const handleEnterVoiceMode = () => {
    setLangMenuOpen(false);
    if (voice.isListening) {
      voice.cancelListening();
    }
    onEnterVoiceMode?.();
  };

  return (
    <div
      className={`rounded-xl border bg-surface shadow-lg transition-all ${
        voice.isListening
          ? 'border-accent shadow-[0_0_24px_-6px_rgba(157,123,255,0.35)]'
          : 'border-line-strong focus-within:border-accent focus-within:shadow-[0_0_24px_-6px_rgba(157,123,255,0.25)]'
      }`}
    >
      {/* Selected Attachments Strip */}
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2 border-b border-line px-3.5 py-2.5 bg-surface-dim rounded-t-xl">
          {attachments.map((att) => (
            <div
              key={att.id}
              className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs max-w-[260px] ${
                att.kind === 'unsupported'
                  ? 'border-danger/50 bg-danger/10 text-danger'
                  : 'border-line bg-surface text-ink'
              }`}
            >
              {att.kind === 'image' && att.previewUrl ? (
                <img
                  src={att.previewUrl}
                  alt={att.name}
                  className="h-6 w-6 rounded object-cover shrink-0"
                />
              ) : att.kind === 'unsupported' ? (
                <AlertCircle className="h-3.5 w-3.5 shrink-0 text-danger" />
              ) : att.kind === 'image' ? (
                <ImageIcon className="h-3.5 w-3.5 shrink-0 text-ice" />
              ) : (
                <FileText className="h-3.5 w-3.5 shrink-0 text-accent" />
              )}

              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{att.name}</div>
                <div className="font-mono text-[10px] opacity-80 truncate">
                  {att.kind === 'unsupported'
                    ? att.unsupportedReason
                    : `${att.kind.toUpperCase()} · ${formatBytes(att.size)}`}
                </div>
              </div>

              <button
                type="button"
                onClick={() => removeAttachment(att.id)}
                aria-label={`Remove ${att.name}`}
                className="rounded p-0.5 opacity-75 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {hasUnsupported && (
        <div className="px-3.5 py-1.5 border-b border-line bg-danger/5 text-[11px] text-danger">
          Unsupported files will not be sent. Supported formats: PDF, TXT, Markdown, CSV, JSON, code files, and images (PNG/JPEG/WebP/GIF).
        </div>
      )}

      {/* Voice Listening Indicator */}
      {voice.isListening && (
        <div
          role="status"
          aria-live="polite"
          className={`flex items-center justify-between gap-3 border-b border-line bg-accent-soft px-3.5 py-2 text-xs ${
            attachments.length === 0 ? 'rounded-t-xl' : ''
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-danger" />
            </span>
            <span className="font-medium text-ink truncate">
              Listening ({voice.currentLanguageOption.label})…
            </span>
            <span className="hidden sm:inline text-[11px] text-ink-muted truncate">
              Speak naturally — review or edit before sending
            </span>
          </div>

          <button
            type="button"
            onClick={voice.stopListening}
            className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-2.5 py-1 text-[11px] font-medium text-ink hover:bg-surface-high transition-colors shrink-0"
          >
            <Square className="h-2.5 w-2.5 fill-current text-danger" />
            <span>Stop</span>
          </button>
        </div>
      )}

      {/* Voice Error / Unsupported Browser Notice */}
      {voice.error && (
        <div
          role="alert"
          className={`flex items-center justify-between gap-2.5 border-b border-line bg-danger/10 px-3.5 py-2 text-xs text-danger ${
            attachments.length === 0 && !voice.isListening ? 'rounded-t-xl' : ''
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span className="leading-snug">{voice.error}</span>
          </div>
          <button
            type="button"
            onClick={voice.clearError}
            aria-label="Dismiss voice notice"
            className="rounded p-0.5 opacity-75 hover:opacity-100 shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Input Area */}
      <div className="px-3.5 pt-3 pb-2">
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={handleTextareaChange}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder={
            voice.isListening
              ? `Listening in ${voice.currentLanguageOption.label}...`
              : 'Ask anything, speak with the mic, or attach a file...'
          }
          aria-label="Message NEXUS AI"
          className="w-full max-h-[200px] bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none resize-none leading-relaxed"
        />
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2 px-3 pb-2.5 pt-1">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            disabled={isStreaming || processingFiles}
            onClick={() => fileInputRef.current?.click()}
            title="Attach PDF, image, or text file"
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-dim px-2.5 py-1.5 text-xs text-ink-muted hover:border-line-strong hover:text-ink disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Paperclip className="h-3.5 w-3.5" />
            <span>{processingFiles ? 'Reading...' : 'Attach'}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.pdf,.txt,.md,.markdown,.csv,.json,.ts,.tsx,.js,.jsx,.py,.html,.css,.xml,.yaml,.yml,.sql,.log"
            onChange={handleFileChange}
            className="hidden"
          />
          <span className="hidden md:inline font-mono text-[10px] text-ink-subtle truncate">
            Enter to send · Shift+Enter for new line
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Speech Recognition Language Selector */}
          <div className="relative" ref={langMenuRef}>
            <button
              type="button"
              disabled={disabled || isStreaming}
              onClick={() => setLangMenuOpen((open) => !open)}
              title={`Voice language: ${voice.currentLanguageOption.label}`}
              aria-label={`Voice recognition language: ${voice.currentLanguageOption.label}`}
              aria-expanded={langMenuOpen}
              aria-haspopup="listbox"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface-dim px-2 text-[11px] font-medium text-ink-muted hover:border-line-strong hover:text-ink disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              <Languages className="h-3.5 w-3.5 text-ink-subtle shrink-0" />
              <span>{voice.currentLanguageOption.shortLabel}</span>
              <ChevronDown className="h-3 w-3 text-ink-subtle shrink-0" />
            </button>

            {langMenuOpen && (
              <div
                role="listbox"
                aria-label="Select voice recognition language"
                className="absolute bottom-full right-0 mb-2 w-56 rounded-xl border border-line-strong bg-surface p-1.5 shadow-xl z-30"
              >
                <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-ink-subtle">
                  Voice Input Language
                </div>
                {VOICE_LANGUAGE_OPTIONS.map((opt) => {
                  const selected = opt.code === voice.language;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => handleSelectLanguage(opt.code)}
                      className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors ${
                        selected
                          ? 'bg-surface-high text-ink'
                          : 'text-ink-muted hover:bg-surface-dim hover:text-ink'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium">{opt.label}</div>
                        <div className="text-[10px] text-ink-subtle truncate">
                          {opt.description}
                        </div>
                      </div>
                      {selected && <Check className="h-3.5 w-3.5 text-accent shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Microphone Button */}
          <button
            type="button"
            disabled={disabled || isStreaming}
            onClick={handleMicClick}
            title={
              !voice.isSupported
                ? 'Voice input unavailable in this browser'
                : voice.isListening
                ? 'Stop listening'
                : `Voice input (${voice.currentLanguageOption.label})`
            }
            aria-label={voice.isListening ? 'Stop voice input' : 'Start voice input'}
            aria-pressed={voice.isListening}
            className={`relative inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
              voice.isListening
                ? 'border-danger/60 bg-danger/15 text-danger ring-2 ring-danger/25'
                : 'border-line bg-surface-dim text-ink-muted hover:border-line-strong hover:text-ink'
            }`}
          >
            {voice.isListening ? (
              <MicOff className="h-4 w-4 animate-pulse" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </button>

          {/* Voice Conversation Mode Button */}
          {onEnterVoiceMode && (
            <button
              type="button"
              disabled={disabled || isStreaming}
              onClick={handleEnterVoiceMode}
              title="Open voice conversation mode"
              aria-label="Open voice conversation mode"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface-dim px-2.5 text-xs font-medium text-ink-muted hover:border-accent/60 hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              <AudioLines className="h-3.5 w-3.5 text-accent shrink-0" />
              <span className="hidden sm:inline">Voice</span>
            </button>
          )}

          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line-strong bg-surface-high px-3 text-xs font-medium text-ink hover:bg-surface-highest transition-colors whitespace-nowrap"
            >
              <Square className="h-3 w-3 fill-current text-danger" />
              <span>Stop</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!canSend}
              onClick={triggerSend}
              aria-label="Send message"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent-deep text-white hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed transition-opacity"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
