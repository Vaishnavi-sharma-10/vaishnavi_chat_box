import { useEffect, useRef, useState } from 'react';
import { Loader2, Send, Sparkles, X } from 'lucide-react';
import type { Workspace } from '../../types/workspace';
import { aiService } from '../../services/ai';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { formatRelativeTime } from '../../utils/format';

interface Props {
  workspace: Workspace;
  onClose?: () => void;
}

const SUGGESTED_COMMANDS = [
  'Summarize this workspace',
  'Add a task to the launch plan',
  'Create a timeline',
  'Add a research section',
  'Organize these tasks into phases',
  'Change the workspace layout',
  'Add a checklist',
];

export function ContextualAssistantPanel({ workspace, onClose }: Props) {
  const { appendAssistantTurn } = useWorkspaceStore();
  const { settings } = useSettingsStore();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [workspace.assistantHistory.length]);

  const sendPrompt = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setInput('');
    setBusy(true);
    try {
      const res = await aiService.processAssistantRequest(
        trimmed,
        workspace,
        settings.aiSimulation.responseVerbosity
      );
      appendAssistantTurn(workspace.id, trimmed, res.reply, res.mutation);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendPrompt(input);
  };

  return (
    <aside className="flex flex-col h-full rounded-xl border border-line bg-surface overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-accent shrink-0" />
            <h2 className="text-sm font-semibold text-ink truncate">Workspace Assistant</h2>
          </div>
          <p className="font-mono text-[10px] text-ink-subtle truncate mt-0.5">
            {aiService.providerLabel} · {workspace.widgets.length} modules in context
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close assistant panel"
            className="rounded-md p-1 text-ink-subtle hover:bg-surface-high hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Message Feed */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[260px]">
        {workspace.assistantHistory.length === 0 && (
          <div className="rounded-lg border border-dashed border-line bg-surface-dim p-3.5 text-xs text-ink-muted leading-relaxed">
            This contextual assistant inspects your active workspace state and can summarize progress, add tasks or widgets, reorganize phases, or toggle layout modes.
          </div>
        )}

        {workspace.assistantHistory.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${
              msg.role === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            <div
              className={`max-w-[92%] rounded-lg px-3 py-2.5 text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-accent-deep text-white'
                  : 'border border-line bg-surface-dim text-ink'
              }`}
            >
              <p>{msg.content}</p>
              {msg.appliedAction && (
                <div className="mt-2 pt-1.5 border-t border-line/60 font-mono text-[10px] text-ice">
                  Applied: {msg.appliedAction}
                </div>
              )}
            </div>
            <span className="mt-1 font-mono text-[10px] text-ink-subtle">
              {msg.role === 'user' ? 'You' : 'Assistant'} · {formatRelativeTime(msg.timestamp)}
            </span>
          </div>
        ))}

        {busy && (
          <div className="flex items-center gap-2 text-xs text-ink-muted font-mono">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
            <span>Evaluating workspace context...</span>
          </div>
        )}
      </div>

      {/* Quick Suggestions */}
      {settings.aiSimulation.autoSuggestWidgets && (
        <div className="border-t border-line bg-surface-dim px-3 py-2.5">
          <div className="font-mono text-[10px] text-ink-subtle mb-1.5">Quick Actions</div>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_COMMANDS.slice(0, 4).map((cmd) => (
              <button
                key={cmd}
                type="button"
                disabled={busy}
                onClick={() => sendPrompt(cmd)}
                className="rounded border border-line bg-surface px-2 py-1 text-[11px] text-ink-muted hover:border-accent/50 hover:text-ink transition-colors text-left"
              >
                {cmd}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSubmit} className="border-t border-line p-3 bg-surface">
        <div className="flex items-center gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={busy}
            placeholder="Ask assistant to modify or summarize..."
            className="flex-1 rounded-lg border border-line bg-surface-dim px-3 py-2 text-xs text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || busy}
            aria-label="Send assistant message"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-deep text-white hover:opacity-90 disabled:opacity-40 transition-opacity"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </form>
    </aside>
  );
}
