import { useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Check, GripVertical, Pencil, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import type { WidgetInstance, WidgetSpan } from '../../types/workspace';
import { WIDGET_LABELS } from '../../types/ai';

interface WidgetShellProps {
  widget: WidgetInstance;
  layoutMode: 'grid' | 'stack';
  canMoveUp: boolean;
  canMoveDown: boolean;
  onRename: (title: string) => void;
  onSpanChange: (span: WidgetSpan) => void;
  onMove: (dir: 'up' | 'down') => void;
  onRemove: () => void;
  onDragStart?: (id: string) => void;
  onDragOver?: (e: React.DragEvent, id: string) => void;
  onDrop?: (id: string) => void;
  isDragTarget?: boolean;
  children: ReactNode;
}

export function WidgetShell({
  widget,
  layoutMode,
  canMoveUp,
  canMoveDown,
  onRename,
  onSpanChange,
  onMove,
  onRemove,
  onDragStart,
  onDragOver,
  onDrop,
  isDragTarget,
  children,
}: WidgetShellProps) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(widget.title);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const effectiveSpan: WidgetSpan = layoutMode === 'stack' ? 'full' : widget.config.span;
  const spanClasses =
    effectiveSpan === 'full'
      ? 'lg:col-span-12'
      : effectiveSpan === 'third'
      ? 'lg:col-span-4'
      : 'lg:col-span-6';

  const commitTitle = () => {
    setEditingTitle(false);
    if (draftTitle.trim() && draftTitle.trim() !== widget.title) {
      onRename(draftTitle.trim());
    } else {
      setDraftTitle(widget.title);
    }
  };

  return (
    <motion.section
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      draggable={Boolean(onDragStart)}
      onDragStart={() => onDragStart?.(widget.id)}
      onDragOver={(e) => onDragOver?.(e, widget.id)}
      onDrop={() => onDrop?.(widget.id)}
      className={`col-span-12 ${spanClasses} flex flex-col rounded-xl border bg-surface transition-colors ${
        isDragTarget ? 'border-accent ring-1 ring-accent/40' : 'border-line'
      }`}
    >
      {/* Widget Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span
            className="hidden sm:inline-flex text-ink-subtle cursor-grab active:cursor-grabbing"
            title="Drag to reorder"
          >
            <GripVertical className="h-4 w-4" />
          </span>

          {editingTitle ? (
            <div className="flex items-center gap-1.5 min-w-0 flex-1 max-w-xs">
              <input
                autoFocus
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                onBlur={commitTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitTitle();
                  if (e.key === 'Escape') {
                    setDraftTitle(widget.title);
                    setEditingTitle(false);
                  }
                }}
                className="w-full rounded border border-accent bg-surface-low px-2 py-0.5 text-sm font-semibold text-ink focus:outline-none"
              />
              <button
                type="button"
                onClick={commitTitle}
                aria-label="Save title"
                className="rounded p-1 text-accent hover:bg-surface-high"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <h3 className="text-sm font-semibold text-ink truncate">{widget.title}</h3>
              <button
                type="button"
                onClick={() => {
                  setDraftTitle(widget.title);
                  setEditingTitle(true);
                }}
                aria-label="Edit widget title"
                className="rounded p-1 text-ink-subtle hover:bg-surface-high hover:text-ink transition-colors"
              >
                <Pencil className="h-3 w-3" />
              </button>
              <span className="hidden sm:inline text-xs font-mono text-ink-subtle whitespace-nowrap">
                · {WIDGET_LABELS[widget.type]}
              </span>
            </div>
          )}
        </div>

        {/* Layout & Action Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {layoutMode === 'grid' && (
            <div
              className="hidden lg:inline-flex items-center rounded-md border border-line bg-surface-dim p-0.5"
              role="group"
              aria-label="Widget width"
            >
              {(['third', 'half', 'full'] as WidgetSpan[]).map((span) => (
                <button
                  key={span}
                  type="button"
                  onClick={() => onSpanChange(span)}
                  className={`px-1.5 py-0.5 font-mono text-[10px] rounded transition-colors whitespace-nowrap ${
                    widget.config.span === span
                      ? 'bg-surface-high text-ink font-medium'
                      : 'text-ink-subtle hover:text-ink'
                  }`}
                >
                  {span === 'third' ? '1/3' : span === 'half' ? '1/2' : 'Full'}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center border border-line rounded-md bg-surface-dim">
            <button
              type="button"
              disabled={!canMoveUp}
              onClick={() => onMove('up')}
              aria-label="Move widget up"
              className="p-1 text-ink-subtle hover:text-ink disabled:opacity-30 transition-colors"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={!canMoveDown}
              onClick={() => onMove('down')}
              aria-label="Move widget down"
              className="p-1 text-ink-subtle hover:text-ink disabled:opacity-30 transition-colors border-l border-line"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          </div>

          {confirmRemove ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onRemove}
                className="rounded px-2 py-1 text-[11px] font-medium bg-danger text-white hover:opacity-90"
              >
                Remove
              </button>
              <button
                type="button"
                onClick={() => setConfirmRemove(false)}
                className="rounded px-2 py-1 text-[11px] text-ink-muted hover:bg-surface-high"
              >
                Keep
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmRemove(true)}
              aria-label="Remove widget"
              className="rounded-md p-1.5 text-ink-subtle hover:bg-surface-high hover:text-danger transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Widget Body */}
      <div className="p-4 flex-1 min-w-0">{children}</div>
    </motion.section>
  );
}
