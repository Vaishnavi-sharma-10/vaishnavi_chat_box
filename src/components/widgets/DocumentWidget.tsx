import { Heading2, Info, Pilcrow, Trash2 } from 'lucide-react';
import type { DocumentBlock, DocumentData } from '../../types/workspace';
import { createId } from '../../utils/id';

interface Props {
  data: DocumentData;
  onChange: (next: DocumentData) => void;
}

export function DocumentWidget({ data, onChange }: Props) {
  const wordCount = data.blocks.reduce((sum, b) => {
    const words = b.content.trim() ? b.content.trim().split(/\s+/).length : 0;
    return sum + words;
  }, 0);

  const addBlock = (type: DocumentBlock['type']) => {
    onChange({
      ...data,
      blocks: [
        ...data.blocks,
        {
          id: createId('blk'),
          type,
          content:
            type === 'heading'
              ? 'New Section Heading'
              : type === 'callout'
              ? 'Key principle or highlight...'
              : 'Write paragraph content...',
        },
      ],
    });
  };

  const updateBlock = (id: string, content: string) => {
    onChange({
      ...data,
      blocks: data.blocks.map((b) => (b.id === id ? { ...b, content } : b)),
    });
  };

  const removeBlock = (id: string) => {
    onChange({
      ...data,
      blocks: data.blocks.filter((b) => b.id !== id),
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-line">
        <input
          value={data.subtitle || ''}
          onChange={(e) => onChange({ ...data, subtitle: e.target.value })}
          placeholder="Document subtitle..."
          className="bg-transparent text-xs font-mono text-ink-muted placeholder:text-ink-subtle focus:outline-none focus:text-ink min-w-[180px]"
        />
        <span className="font-mono text-[11px] text-ink-subtle tabular-nums">
          {wordCount} words
        </span>
      </div>

      <div className="space-y-2.5">
        {data.blocks.map((block) => (
          <div key={block.id} className="group flex items-start gap-2">
            {block.type === 'heading' ? (
              <input
                value={block.content}
                onChange={(e) => updateBlock(block.id, e.target.value)}
                className="flex-1 rounded-md bg-transparent px-2 py-1 text-base font-semibold text-ink focus:bg-surface-dim focus:outline-none focus:ring-1 focus:ring-accent"
              />
            ) : block.type === 'callout' ? (
              <textarea
                rows={2}
                value={block.content}
                onChange={(e) => updateBlock(block.id, e.target.value)}
                className="flex-1 rounded-lg border border-accent/35 bg-accent-soft px-3 py-2 text-xs font-medium text-ink leading-relaxed focus:border-accent focus:outline-none resize-none"
              />
            ) : (
              <textarea
                rows={3}
                value={block.content}
                onChange={(e) => updateBlock(block.id, e.target.value)}
                className="flex-1 rounded-lg border border-line bg-surface-dim px-3 py-2 text-[13px] text-ink-muted leading-relaxed focus:border-accent focus:text-ink focus:outline-none resize-y"
              />
            )}

            <button
              type="button"
              onClick={() => removeBlock(block.id)}
              aria-label="Remove block"
              className="mt-1 rounded p-1 text-ink-subtle opacity-60 group-hover:opacity-100 hover:bg-surface-high hover:text-danger transition-opacity"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-line">
        <button
          type="button"
          onClick={() => addBlock('heading')}
          className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-dim px-2.5 py-1 text-[11px] font-medium text-ink-muted hover:text-ink"
        >
          <Heading2 className="h-3.5 w-3.5" />
          <span>Add Heading</span>
        </button>
        <button
          type="button"
          onClick={() => addBlock('paragraph')}
          className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-dim px-2.5 py-1 text-[11px] font-medium text-ink-muted hover:text-ink"
        >
          <Pilcrow className="h-3.5 w-3.5" />
          <span>Add Paragraph</span>
        </button>
        <button
          type="button"
          onClick={() => addBlock('callout')}
          className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-dim px-2.5 py-1 text-[11px] font-medium text-ink-muted hover:text-ink"
        >
          <Info className="h-3.5 w-3.5" />
          <span>Add Callout</span>
        </button>
      </div>
    </div>
  );
}
