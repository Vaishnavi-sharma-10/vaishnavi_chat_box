import { Clock, List, Type } from 'lucide-react';
import type { NotesData } from '../../types/workspace';
import { formatRelativeTime } from '../../utils/format';

interface Props {
  data: NotesData;
  onChange: (next: NotesData) => void;
}

export function NotesWidget({ data, onChange }: Props) {
  const words = data.content.trim() ? data.content.trim().split(/\s+/).length : 0;

  const insertSnippet = (snippet: string) => {
    const prefix = data.content && !data.content.endsWith('\n') ? '\n' : '';
    onChange({
      content: `${data.content}${prefix}${snippet}`,
      lastSavedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="flex flex-col gap-2.5 h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-line">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => insertSnippet('## Section Title\n')}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-ink-muted hover:bg-surface-high hover:text-ink transition-colors"
          >
            <Type className="h-3 w-3" />
            <span>Heading</span>
          </button>
          <button
            type="button"
            onClick={() => insertSnippet('- ')}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-ink-muted hover:bg-surface-high hover:text-ink transition-colors"
          >
            <List className="h-3 w-3" />
            <span>Bullet</span>
          </button>
          <button
            type="button"
            onClick={() =>
              insertSnippet(`[${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}] `)
            }
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-ink-muted hover:bg-surface-high hover:text-ink transition-colors"
          >
            <Clock className="h-3 w-3" />
            <span>Timestamp</span>
          </button>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] text-ink-subtle tabular-nums">
          <span>{words} words</span>
          <span>Saved {formatRelativeTime(data.lastSavedAt)}</span>
        </div>
      </div>

      <textarea
        value={data.content}
        onChange={(e) =>
          onChange({
            content: e.target.value,
            lastSavedAt: new Date().toISOString(),
          })
        }
        rows={7}
        placeholder="Write notes, meeting decisions, or working ideas..."
        className="w-full flex-1 rounded-lg border border-line bg-surface-dim p-3 text-[13px] leading-relaxed text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none resize-y min-h-[160px]"
      />
    </div>
  );
}
