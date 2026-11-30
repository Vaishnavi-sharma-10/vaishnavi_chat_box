import { useRef, useState } from 'react';
import {
  ArrowRight,
  Compass,
  FilePlus2,
  GitBranch,
  Layers,
  Loader2,
  Paperclip,
  Sparkles,
  X,
} from 'lucide-react';
import type { PromptMode } from '../../types/ai';

interface PromptComposerProps {
  prompt: string;
  onPromptChange: (value: string) => void;
  mode: PromptMode;
  onModeChange: (mode: PromptMode) => void;
  attachedContext: string;
  onAttachedContextChange: (ctx: string) => void;
  isGenerating: boolean;
  onSubmit: () => void;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
}

const MODES: { id: PromptMode; label: string; icon: typeof Sparkles }[] = [
  { id: 'multimodal', label: 'Adaptive Workspace', icon: Sparkles },
  { id: 'structured_plan', label: 'Structured Plan', icon: GitBranch },
  { id: 'research_synthesis', label: 'Research Synthesis', icon: Compass },
  { id: 'open_canvas', label: 'Open Canvas', icon: Layers },
];

export function PromptComposer({
  prompt,
  onPromptChange,
  mode,
  onModeChange,
  attachedContext,
  onAttachedContextChange,
  isGenerating,
  onSubmit,
  textareaRef,
}: PromptComposerProps) {
  const [attachOpen, setAttachOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (prompt.trim() && !isGenerating) {
        onSubmit();
      }
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      onAttachedContextChange(text.slice(0, 1800));
      setAttachOpen(true);
    } catch {
      // Ignore unreadable binary files
    }
    e.target.value = '';
  };

  return (
    <div className="rounded-xl border border-line-strong bg-surface shadow-2xl transition-all focus-within:border-accent focus-within:shadow-[0_0_28px_-6px_rgba(157,123,255,0.28)]">
      {/* Mode Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Planning mode">
          {MODES.map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onModeChange(m.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-mono text-xs transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-surface-high text-accent font-medium'
                    : 'text-ink-muted hover:bg-surface-low hover:text-ink'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        <span className="font-mono text-[11px] text-ink-subtle">
          {isGenerating ? 'Planning workspace...' : 'Simulated Planner'}
        </span>
      </div>

      {/* Main Prompt Input */}
      <div className="px-4 pt-4 pb-3">
        <textarea
          ref={textareaRef}
          value={prompt}
          onChange={(e) => onPromptChange(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isGenerating}
          rows={3}
          placeholder="What are you trying to accomplish?"
          aria-label="What are you trying to accomplish?"
          className="w-full bg-transparent text-base sm:text-lg font-medium text-ink placeholder:text-ink-subtle focus:outline-none resize-none leading-relaxed disabled:opacity-60"
        />

        {attachOpen && (
          <div className="mt-3 rounded-lg border border-line bg-surface-dim p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] text-ink-muted">
                Context Brief (seeded into workspace notes)
              </span>
              <button
                type="button"
                onClick={() => {
                  onAttachedContextChange('');
                  setAttachOpen(false);
                }}
                aria-label="Remove attached context"
                className="rounded p-1 text-ink-subtle hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <textarea
              rows={2}
              value={attachedContext}
              onChange={(e) => onAttachedContextChange(e.target.value)}
              placeholder="Paste reference notes, constraints, or goals to carry into the generated workspace..."
              className="w-full rounded border border-line bg-surface px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none resize-y"
            />
          </div>
        )}
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-line px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAttachOpen(!attachOpen)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-xs transition-colors whitespace-nowrap shrink-0 ${
              attachOpen || attachedContext
                ? 'border-accent/50 bg-accent-soft text-accent'
                : 'border-line bg-surface-dim text-ink-muted hover:border-line-strong hover:text-ink'
            }`}
          >
            <Paperclip className="h-3.5 w-3.5" />
            <span>{attachedContext ? 'Context Attached' : 'Attach Context'}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface-dim px-2.5 py-1.5 font-mono text-xs text-ink-muted hover:border-line-strong hover:text-ink transition-colors whitespace-nowrap shrink-0"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            <span>Import Text File</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,.csv,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        <div className="flex items-center justify-end gap-3">
          <span className="hidden md:inline font-mono text-[11px] text-ink-subtle">
            ⌘ + Enter
          </span>
          <button
            type="button"
            disabled={!prompt.trim() || isGenerating}
            onClick={onSubmit}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent-deep px-5 py-2.5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed transition-all shadow-sm whitespace-nowrap shrink-0"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Assembling Workspace...</span>
              </>
            ) : (
              <>
                <span>Create Workspace</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
