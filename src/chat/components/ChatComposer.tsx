import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  FileText,
  Image as ImageIcon,
  Paperclip,
  Square,
  X,
} from 'lucide-react';
import type { ChatAttachment } from '../types/chat';
import { formatBytes, processSelectedFiles } from '../utils/attachments';

interface ChatComposerProps {
  value: string;
  onChange: (val: string) => void;
  attachments: ChatAttachment[];
  onAttachmentsChange: (next: ChatAttachment[]) => void;
  isStreaming: boolean;
  disabled?: boolean;
  onSend: () => void;
  onStop: () => void;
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
}: ChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [processingFiles, setProcessingFiles] = useState(false);

  // Auto-grow textarea up to 200px
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming && !disabled && (value.trim() || validAttachments.length > 0)) {
        onSend();
      }
    }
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

  const validAttachments = attachments.filter((a) => a.kind !== 'unsupported');
  const hasUnsupported = attachments.some((a) => a.kind === 'unsupported');
  const canSend = !disabled && (value.trim().length > 0 || validAttachments.length > 0);

  return (
    <div className="rounded-xl border border-line-strong bg-surface shadow-lg transition-all focus-within:border-accent focus-within:shadow-[0_0_24px_-6px_rgba(157,123,255,0.25)]">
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

      {/* Input Area */}
      <div className="px-3.5 pt-3 pb-2">
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder="Ask anything, paste code, attach a PDF or image..."
          aria-label="Message NEXUS AI"
          className="w-full max-h-[200px] bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none resize-none leading-relaxed"
        />
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2 px-3 pb-2.5 pt-1">
        <div className="flex items-center gap-2">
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
          <span className="hidden sm:inline font-mono text-[10px] text-ink-subtle">
            Enter to send · Shift+Enter for new line
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface-high px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-highest transition-colors whitespace-nowrap"
            >
              <Square className="h-3 w-3 fill-current text-danger" />
              <span>Stop</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!canSend}
              onClick={onSend}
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
