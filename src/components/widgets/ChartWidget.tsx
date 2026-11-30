import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { BudgetData, ChartData, TaskBoardData, Workspace } from '../../types/workspace';
import { createId } from '../../utils/id';

interface Props {
  data: ChartData;
  workspace?: Workspace;
  onChange: (next: ChartData) => void;
}

export function ChartWidget({ data, workspace, onChange }: Props) {
  const [label, setLabel] = useState('');
  const [value, setValue] = useState('');
  const [editing, setEditing] = useState(false);

  const activeSeries = useMemo(() => {
    if (data.sourceMode === 'workspace_tasks' && workspace) {
      const board = workspace.widgets.find((w) => w.type === 'task_board');
      if (board) {
        const bData = board.data as TaskBoardData;
        return bData.columns.map((col) => ({
          id: col.id,
          label: col.title,
          value: bData.tasks.filter((t) => t.columnId === col.id).length,
        }));
      }
    }
    if (data.sourceMode === 'workspace_budget' && workspace) {
      const budget = workspace.widgets.find((w) => w.type === 'budget');
      if (budget) {
        const bData = budget.data as BudgetData;
        const grouped = new Map<string, number>();
        bData.entries.forEach((e) => {
          grouped.set(e.category, (grouped.get(e.category) || 0) + e.amount);
        });
        return Array.from(grouped.entries()).map(([cat, amt]) => ({
          id: cat,
          label: cat,
          value: amt,
        }));
      }
    }
    return data.series;
  }, [data.sourceMode, data.series, workspace]);

  const maxVal = Math.max(1, ...activeSeries.map((s) => s.value));
  const unit =
    data.sourceMode === 'workspace_tasks'
      ? ' tasks'
      : data.sourceMode === 'workspace_budget'
      ? '$'
      : data.unit || '';

  const handleAddPoint = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(value);
    if (!label.trim() || Number.isNaN(num)) return;
    onChange({
      ...data,
      sourceMode: 'custom',
      series: [...data.series, { id: createId('pt'), label: label.trim(), value: num }],
    });
    setLabel('');
    setValue('');
  };

  const removePoint = (id: string) => {
    onChange({
      ...data,
      series: data.series.filter((s) => s.id !== id),
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-ink-muted">
          {data.sourceMode === 'workspace_tasks'
            ? 'Live count from workspace Task Board'
            : data.sourceMode === 'workspace_budget'
            ? 'Live breakdown from workspace Budget'
            : data.subtitle || 'Metric visualization'}
        </span>

        <div className="flex items-center gap-1.5">
          <select
            value={data.sourceMode || 'custom'}
            onChange={(e) =>
              onChange({
                ...data,
                sourceMode: e.target.value as ChartData['sourceMode'],
              })
            }
            aria-label="Chart data source"
            className="rounded border border-line bg-surface-dim px-2 py-1 text-[11px] text-ink-muted focus:border-accent focus:outline-none"
          >
            <option value="custom">Custom Series</option>
            <option value="workspace_tasks">Sync: Task Board</option>
            <option value="workspace_budget">Sync: Budget</option>
          </select>

          <button
            type="button"
            onClick={() => setEditing(!editing)}
            className="rounded border border-line bg-surface-dim px-2 py-1 text-[11px] text-ink-muted hover:text-ink"
          >
            {editing ? 'Done' : 'Edit Data'}
          </button>
        </div>
      </div>

      {/* Architectural Bar Chart */}
      {activeSeries.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line p-6 text-center text-xs text-ink-subtle">
          No data points available for this source.
        </div>
      ) : (
        <div className="rounded-lg border border-line bg-surface-dim p-4">
          <div className="space-y-2.5">
            {activeSeries.map((point, index) => {
              const pct = Math.max(4, Math.round((point.value / maxVal) * 100));
              const displayValue =
                unit === '$' ? `$${point.value.toLocaleString()}` : `${point.value}${unit}`;
              return (
                <div key={point.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-ink truncate">{point.label}</span>
                    <span className="font-mono text-[11px] tabular-nums text-ink-muted">
                      {displayValue}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded bg-surface-high overflow-hidden">
                    <div
                      className={`h-full rounded transition-all duration-300 ${
                        index % 2 === 0 ? 'bg-accent-deep' : 'bg-ice'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {editing && (
        <div className="rounded-lg border border-line bg-surface-dim p-3 space-y-2.5">
          <div className="space-y-1.5">
            {data.series.map((point) => (
              <div key={point.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="text-ink truncate">{point.label}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="number"
                    value={point.value}
                    onChange={(e) => {
                      const nextVal = Number(e.target.value) || 0;
                      onChange({
                        ...data,
                        sourceMode: 'custom',
                        series: data.series.map((s) =>
                          s.id === point.id ? { ...s, value: nextVal } : s
                        ),
                      });
                    }}
                    className="w-20 rounded border border-line bg-surface px-2 py-1 font-mono text-xs text-ink tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => removePoint(point.id)}
                    aria-label="Delete point"
                    className="rounded p-1 text-ink-subtle hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddPoint} className="flex items-center gap-2 pt-2 border-t border-line">
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Label"
              className="flex-1 rounded border border-line bg-surface px-2.5 py-1 text-xs text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
            />
            <input
              type="number"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Value"
              className="w-24 rounded border border-line bg-surface px-2.5 py-1 font-mono text-xs text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded bg-accent-deep px-2.5 py-1 text-xs font-medium text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
