import { useState } from 'react';
import { Calendar, Plus, Trash2 } from 'lucide-react';
import type { TimelineData, TimelineMilestone } from '../../types/workspace';
import { createId } from '../../utils/id';

interface Props {
  data: TimelineData;
  onChange: (next: TimelineData) => void;
}

const STATUS_LABEL: Record<TimelineMilestone['status'], string> = {
  planned: 'Planned',
  in_progress: 'In Progress',
  completed: 'Completed',
};

export function TimelineWidget({ data, onChange }: Props) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2026-12-20');
  const [phase, setPhase] = useState('Phase 04');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const ms: TimelineMilestone = {
      id: createId('ms'),
      title: title.trim(),
      date,
      phase: phase.trim() || 'Milestone',
      progress: 0,
      status: 'planned',
    };
    onChange({ milestones: [...data.milestones, ms] });
    setTitle('');
    setAdding(false);
  };

  const updateMilestone = (id: string, patch: Partial<TimelineMilestone>) => {
    onChange({
      milestones: data.milestones.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    });
  };

  const removeMilestone = (id: string) => {
    onChange({
      milestones: data.milestones.filter((m) => m.id !== id),
    });
  };

  return (
    <div className="space-y-3">
      <div className="space-y-2.5">
        {data.milestones.length === 0 && (
          <div className="rounded-lg border border-dashed border-line p-5 text-center text-xs text-ink-subtle">
            No milestones yet. Add your first timeline checkpoint below.
          </div>
        )}

        {data.milestones.map((m, idx) => (
          <div
            key={m.id}
            className="relative flex gap-3 rounded-lg border border-line bg-surface-dim p-3"
          >
            {/* Vertical Timeline Track */}
            <div className="flex flex-col items-center pt-1 shrink-0">
              <div
                className={`h-2.5 w-2.5 rounded-full ${
                  m.status === 'completed'
                    ? 'bg-success'
                    : m.status === 'in_progress'
                    ? 'bg-accent'
                    : 'bg-line-strong'
                }`}
              />
              {idx < data.milestones.length - 1 && (
                <div className="w-px flex-1 bg-line mt-1.5" />
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-mono text-[11px] text-ink-subtle">
                    <span className="text-accent">{m.phase}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="h-3 w-3" />
                      {m.date}
                    </span>
                  </div>
                  <div className="text-sm font-medium text-ink mt-0.5">{m.title}</div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <select
                    value={m.status}
                    onChange={(e) => {
                      const nextStatus = e.target.value as TimelineMilestone['status'];
                      updateMilestone(m.id, {
                        status: nextStatus,
                        progress:
                          nextStatus === 'completed'
                            ? 100
                            : nextStatus === 'planned'
                            ? 0
                            : Math.max(m.progress, 35),
                      });
                    }}
                    className="rounded border border-line bg-surface px-2 py-1 text-[11px] text-ink-muted focus:border-accent focus:outline-none"
                  >
                    {Object.entries(STATUS_LABEL).map(([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => removeMilestone(m.id)}
                    aria-label="Delete milestone"
                    className="rounded p-1 text-ink-subtle hover:bg-surface-high hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={m.progress}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    updateMilestone(m.id, {
                      progress: val,
                      status: val === 100 ? 'completed' : val > 0 ? 'in_progress' : 'planned',
                    });
                  }}
                  aria-label={`${m.title} progress`}
                  className="flex-1 accent-accent-deep h-1.5 bg-surface-high rounded-lg cursor-pointer"
                />
                <span className="font-mono text-[11px] tabular-nums text-ink-muted w-9 text-right">
                  {m.progress}%
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {adding ? (
        <form
          onSubmit={handleAdd}
          className="rounded-lg border border-line-strong bg-surface-dim p-3 space-y-2.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Milestone title..."
              className="sm:col-span-2 rounded border border-line bg-surface px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
            />
            <input
              value={phase}
              onChange={(e) => setPhase(e.target.value)}
              placeholder="Phase label"
              className="rounded border border-line bg-surface px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded border border-line bg-surface px-2.5 py-1 text-xs font-mono text-ink focus:border-accent focus:outline-none"
            />
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="rounded px-2.5 py-1 text-xs text-ink-muted hover:bg-surface-high"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded bg-accent-deep px-3 py-1 text-xs font-medium text-white"
              >
                Add Milestone
              </button>
            </div>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-dim px-3 py-1.5 text-xs font-medium text-ink-muted hover:border-line-strong hover:text-ink transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Milestone</span>
        </button>
      )}
    </div>
  );
}
