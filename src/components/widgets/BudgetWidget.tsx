import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { BudgetData, BudgetEntry } from '../../types/workspace';
import { formatCurrency } from '../../utils/format';
import { createId } from '../../utils/id';

interface Props {
  data: BudgetData;
  onChange: (next: BudgetData) => void;
}

const NEXT_STATUS: Record<BudgetEntry['status'], BudgetEntry['status']> = {
  planned: 'committed',
  committed: 'paid',
  paid: 'planned',
};

export function BudgetWidget({ data, onChange }: Props) {
  const [item, setItem] = useState('');
  const [category, setCategory] = useState('Operations');
  const [amount, setAmount] = useState('');
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(String(data.totalBudget));

  const allocated = data.entries.reduce((sum, e) => sum + e.amount, 0);
  const remaining = data.totalBudget - allocated;
  const pct = data.totalBudget > 0 ? Math.min(100, Math.round((allocated / data.totalBudget) * 100)) : 0;

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!item.trim() || Number.isNaN(num) || num < 0) return;
    onChange({
      ...data,
      entries: [
        ...data.entries,
        {
          id: createId('bd'),
          item: item.trim(),
          category: category.trim() || 'General',
          amount: num,
          status: 'planned',
        },
      ],
    });
    setItem('');
    setAmount('');
  };

  const cycleStatus = (id: string) => {
    onChange({
      ...data,
      entries: data.entries.map((e) =>
        e.id === id ? { ...e, status: NEXT_STATUS[e.status] } : e
      ),
    });
  };

  const updateAmount = (id: string, val: number) => {
    onChange({
      ...data,
      entries: data.entries.map((e) => (e.id === id ? { ...e, amount: val } : e)),
    });
  };

  const removeEntry = (id: string) => {
    onChange({
      ...data,
      entries: data.entries.filter((e) => e.id !== id),
    });
  };

  const saveTotalBudget = () => {
    const num = Number(budgetDraft);
    if (!Number.isNaN(num) && num >= 0) {
      onChange({ ...data, totalBudget: num });
    }
    setEditingBudget(false);
  };

  return (
    <div className="space-y-3">
      {/* Summary Header */}
      <div className="rounded-lg border border-line bg-surface-dim p-3 space-y-2">
        <div className="grid grid-cols-3 gap-3">
          <div>
            <div className="text-[11px] text-ink-subtle">Total Cap</div>
            {editingBudget ? (
              <input
                autoFocus
                type="number"
                value={budgetDraft}
                onChange={(e) => setBudgetDraft(e.target.value)}
                onBlur={saveTotalBudget}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveTotalBudget();
                }}
                className="mt-0.5 w-24 rounded border border-accent bg-surface px-1.5 py-0.5 font-mono text-sm font-semibold text-ink tabular-nums"
              />
            ) : (
              <button
                type="button"
                onClick={() => {
                  setBudgetDraft(String(data.totalBudget));
                  setEditingBudget(true);
                }}
                title="Click to edit total budget"
                className="mt-0.5 font-mono text-sm font-semibold text-ink tabular-nums hover:text-accent"
              >
                {formatCurrency(data.totalBudget, data.currency)}
              </button>
            )}
          </div>
          <div>
            <div className="text-[11px] text-ink-subtle">Allocated</div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-accent tabular-nums">
              {formatCurrency(allocated, data.currency)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-ink-subtle">Remaining</div>
            <div
              className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                remaining < 0 ? 'text-danger' : 'text-ice'
              }`}
            >
              {formatCurrency(remaining, data.currency)}
            </div>
          </div>
        </div>

        <div className="h-1.5 w-full rounded-full bg-surface-high overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              remaining < 0 ? 'bg-danger' : 'bg-accent-deep'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Entries */}
      <div className="divide-y divide-line border border-line rounded-lg overflow-hidden bg-surface-dim">
        {data.entries.length === 0 && (
          <div className="px-3 py-5 text-center text-xs text-ink-subtle">
            No budget entries yet. Add a line item below.
          </div>
        )}
        {data.entries.map((entry) => (
          <div
            key={entry.id}
            className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 hover:bg-surface transition-colors"
          >
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-ink truncate">{entry.item}</div>
              <div className="font-mono text-[10px] text-ink-subtle">{entry.category}</div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => cycleStatus(entry.id)}
                className={`rounded border px-2 py-0.5 font-mono text-[10px] capitalize transition-colors ${
                  entry.status === 'paid'
                    ? 'border-success/40 text-success bg-success/10'
                    : entry.status === 'committed'
                    ? 'border-ice/40 text-ice bg-ice/10'
                    : 'border-line text-ink-muted bg-surface'
                }`}
              >
                {entry.status}
              </button>

              <input
                type="number"
                value={entry.amount}
                onChange={(e) => updateAmount(entry.id, Math.max(0, Number(e.target.value) || 0))}
                aria-label={`${entry.item} amount`}
                className="w-20 rounded border border-line bg-surface px-2 py-1 text-right font-mono text-xs text-ink tabular-nums focus:border-accent focus:outline-none"
              />

              <button
                type="button"
                onClick={() => removeEntry(entry.id)}
                aria-label="Delete budget entry"
                className="rounded p-1 text-ink-subtle hover:bg-surface-high hover:text-danger"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Entry */}
      <form onSubmit={handleAddEntry} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <input
          value={item}
          onChange={(e) => setItem(e.target.value)}
          placeholder="Line item..."
          className="sm:col-span-5 rounded-lg border border-line bg-surface-dim px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
        />
        <input
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="Category"
          className="sm:col-span-3 rounded-lg border border-line bg-surface-dim px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
        />
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Amount"
          className="sm:col-span-2 rounded-lg border border-line bg-surface-dim px-2.5 py-1.5 font-mono text-xs text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none tabular-nums"
        />
        <button
          type="submit"
          className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-accent-deep px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add</span>
        </button>
      </form>
    </div>
  );
}
