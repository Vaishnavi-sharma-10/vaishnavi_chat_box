import { useState } from 'react';
import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import type { ChecklistData } from '../../types/workspace';
import { createId } from '../../utils/id';

interface Props {
  data: ChecklistData;
  onChange: (next: ChecklistData) => void;
}

export function ChecklistWidget({ data, onChange }: Props) {
  const [newItemText, setNewItemText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  const completedCount = data.items.filter((i) => i.completed).length;
  const totalCount = data.items.length;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemText.trim()) return;
    onChange({
      items: [
        ...data.items,
        { id: createId('chk'), text: newItemText.trim(), completed: false },
      ],
    });
    setNewItemText('');
  };

  const toggleItem = (id: string) => {
    onChange({
      items: data.items.map((i) => (i.id === id ? { ...i, completed: !i.completed } : i)),
    });
  };

  const removeItem = (id: string) => {
    onChange({
      items: data.items.filter((i) => i.id !== id),
    });
  };

  const saveEdit = (id: string) => {
    if (editText.trim()) {
      onChange({
        items: data.items.map((i) => (i.id === id ? { ...i, text: editText.trim() } : i)),
      });
    }
    setEditingId(null);
  };

  return (
    <div className="space-y-3">
      {/* Completion Progress */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-mono tabular-nums">
          <span className="text-ink-muted">
            {completedCount} of {totalCount} completed
          </span>
          <span className="text-accent font-medium">{pct}%</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-surface-high overflow-hidden">
          <div
            className="h-full bg-accent-deep transition-all duration-200"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Items */}
      <div className="divide-y divide-line border border-line rounded-lg overflow-hidden bg-surface-dim">
        {data.items.length === 0 && (
          <div className="px-3 py-5 text-center text-xs text-ink-subtle">
            Checklist is empty. Add your first item below.
          </div>
        )}
        {data.items.map((item) => (
          <div
            key={item.id}
            className="group flex items-center justify-between gap-2.5 px-3 py-2.5 hover:bg-surface transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => toggleItem(item.id)}
                aria-label={`Mark "${item.text}" as ${item.completed ? 'incomplete' : 'complete'}`}
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                  item.completed
                    ? 'border-accent-deep bg-accent-deep text-white'
                    : 'border-line-strong bg-surface hover:border-accent'
                }`}
              >
                {item.completed && <Check className="h-3 w-3" />}
              </button>

              {editingId === item.id ? (
                <input
                  autoFocus
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  onBlur={() => saveEdit(item.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') saveEdit(item.id);
                    if (e.key === 'Escape') setEditingId(null);
                  }}
                  className="w-full rounded border border-accent bg-surface px-2 py-0.5 text-xs text-ink focus:outline-none"
                />
              ) : (
                <span
                  onClick={() => toggleItem(item.id)}
                  className={`text-[13px] cursor-pointer truncate ${
                    item.completed ? 'line-through text-ink-subtle' : 'text-ink'
                  }`}
                >
                  {item.text}
                </span>
              )}
            </div>

            <div className="flex items-center gap-0.5 opacity-70 group-hover:opacity-100 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setEditingId(item.id);
                  setEditText(item.text);
                }}
                aria-label="Edit checklist item"
                className="rounded p-1 text-ink-subtle hover:bg-surface-high hover:text-ink"
              >
                <Pencil className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                aria-label="Remove checklist item"
                className="rounded p-1 text-ink-subtle hover:bg-surface-high hover:text-danger"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Input */}
      <form onSubmit={handleAdd} className="flex items-center gap-2">
        <input
          value={newItemText}
          onChange={(e) => setNewItemText(e.target.value)}
          placeholder="Add checklist item..."
          className="flex-1 rounded-lg border border-line bg-surface-dim px-3 py-1.5 text-xs text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-high px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-highest transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add</span>
        </button>
      </form>
    </div>
  );
}
