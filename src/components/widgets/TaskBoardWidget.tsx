import { useState } from 'react';
import { ArrowLeft, ArrowRight, Pencil, Plus, Trash2 } from 'lucide-react';
import type { TaskBoardData, TaskItem, TaskPriority } from '../../types/workspace';
import { createId } from '../../utils/id';

interface Props {
  data: TaskBoardData;
  onChange: (next: TaskBoardData) => void;
}

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  high: 'text-danger',
  medium: 'text-warning',
  low: 'text-ink-subtle',
};

export function TaskBoardWidget({ data, onChange }: Props) {
  const [addingColId, setAddingColId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPriority, setNewPriority] = useState<TaskPriority>('medium');

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPriority, setEditPriority] = useState<TaskPriority>('medium');

  const handleAddTask = (columnId: string, e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const task: TaskItem = {
      id: createId('tsk'),
      columnId,
      title: newTitle.trim(),
      description: newDesc.trim() || undefined,
      priority: newPriority,
    };
    onChange({
      ...data,
      tasks: [...data.tasks, task],
    });
    setNewTitle('');
    setNewDesc('');
    setNewPriority('medium');
    setAddingColId(null);
  };

  const handleMoveTask = (taskId: string, direction: -1 | 1) => {
    const task = data.tasks.find((t) => t.id === taskId);
    if (!task) return;
    const colIdx = data.columns.findIndex((c) => c.id === task.columnId);
    const nextCol = data.columns[colIdx + direction];
    if (!nextCol) return;
    onChange({
      ...data,
      tasks: data.tasks.map((t) => (t.id === taskId ? { ...t, columnId: nextCol.id } : t)),
    });
  };

  const handleDeleteTask = (taskId: string) => {
    onChange({
      ...data,
      tasks: data.tasks.filter((t) => t.id !== taskId),
    });
  };

  const startEdit = (task: TaskItem) => {
    setEditingTaskId(task.id);
    setEditTitle(task.title);
    setEditDesc(task.description || '');
    setEditPriority(task.priority);
  };

  const saveEdit = (taskId: string) => {
    if (!editTitle.trim()) return;
    onChange({
      ...data,
      tasks: data.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              title: editTitle.trim(),
              description: editDesc.trim() || undefined,
              priority: editPriority,
            }
          : t
      ),
    });
    setEditingTaskId(null);
  };

  return (
    <div
      className={`grid grid-cols-1 gap-3 ${
        data.columns.length >= 4
          ? 'md:grid-cols-2 xl:grid-cols-4'
          : data.columns.length === 3
          ? 'md:grid-cols-3'
          : 'md:grid-cols-2'
      }`}
    >
      {data.columns.map((col, colIndex) => {
        const colTasks = data.tasks.filter((t) => t.columnId === col.id);
        return (
          <div
            key={col.id}
            className="flex flex-col rounded-lg border border-line bg-surface-dim p-3 min-h-[180px]"
          >
            <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-line">
              <span className="text-xs font-semibold text-ink truncate">{col.title}</span>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="font-mono text-[11px] tabular-nums text-ink-subtle">
                  {colTasks.length}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAddingColId(addingColId === col.id ? null : col.id);
                    setNewTitle('');
                    setNewDesc('');
                  }}
                  aria-label={`Add task to ${col.title}`}
                  className="rounded p-1 text-ink-subtle hover:bg-surface-high hover:text-ink transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {addingColId === col.id && (
              <form
                onSubmit={(e) => handleAddTask(col.id, e)}
                className="mb-2.5 rounded-lg border border-line-strong bg-surface p-2.5 space-y-2"
              >
                <input
                  autoFocus
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Task title..."
                  className="w-full rounded border border-line bg-surface-low px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
                />
                <input
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Optional details..."
                  className="w-full rounded border border-line bg-surface-low px-2.5 py-1 text-xs text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
                />
                <div className="flex items-center justify-between gap-2">
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
                    className="rounded border border-line bg-surface-low px-2 py-1 text-[11px] text-ink focus:outline-none"
                  >
                    <option value="low">Low priority</option>
                    <option value="medium">Medium priority</option>
                    <option value="high">High priority</option>
                  </select>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setAddingColId(null)}
                      className="rounded px-2 py-1 text-[11px] text-ink-muted hover:bg-surface-high"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded bg-accent-deep px-2.5 py-1 text-[11px] font-medium text-white hover:opacity-90"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </form>
            )}

            <div className="flex flex-col gap-2 flex-1">
              {colTasks.length === 0 && addingColId !== col.id && (
                <div className="flex-1 flex items-center justify-center py-6 text-center">
                  <span className="text-xs text-ink-subtle">No tasks in {col.title}</span>
                </div>
              )}

              {colTasks.map((task) => {
                if (editingTaskId === task.id) {
                  return (
                    <div
                      key={task.id}
                      className="rounded-lg border border-accent bg-surface p-2.5 space-y-2"
                    >
                      <input
                        autoFocus
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full rounded border border-line bg-surface-low px-2 py-1 text-xs text-ink focus:border-accent focus:outline-none"
                      />
                      <textarea
                        rows={2}
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        placeholder="Optional description"
                        className="w-full rounded border border-line bg-surface-low px-2 py-1 text-xs text-ink focus:border-accent focus:outline-none resize-none"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <select
                          value={editPriority}
                          onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
                          className="rounded border border-line bg-surface-low px-2 py-1 text-[11px] text-ink"
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                        </select>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingTaskId(null)}
                            className="rounded px-2 py-1 text-[11px] text-ink-muted hover:bg-surface-high"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => saveEdit(task.id)}
                            className="rounded bg-accent-deep px-2.5 py-1 text-[11px] font-medium text-white"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={task.id}
                    className="group rounded-lg border border-line bg-surface p-2.5 hover:border-line-strong transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-[13px] font-medium text-ink leading-snug">
                        {task.title}
                      </div>
                      <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(task)}
                          aria-label="Edit task"
                          className="rounded p-1 text-ink-subtle hover:bg-surface-high hover:text-ink"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTask(task.id)}
                          aria-label="Delete task"
                          className="rounded p-1 text-ink-subtle hover:bg-surface-high hover:text-danger"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    {task.description && (
                      <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                        {task.description}
                      </p>
                    )}

                    <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-line/60">
                      <span className={`font-mono text-[10px] capitalize ${PRIORITY_STYLES[task.priority]}`}>
                        {task.priority} priority
                        {task.dueDate ? ` · ${task.dueDate}` : ''}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={colIndex === 0}
                          onClick={() => handleMoveTask(task.id, -1)}
                          aria-label="Move to previous column"
                          className="rounded p-1 text-ink-subtle hover:bg-surface-high hover:text-ink disabled:opacity-25"
                        >
                          <ArrowLeft className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={colIndex === data.columns.length - 1}
                          onClick={() => handleMoveTask(task.id, 1)}
                          aria-label="Move to next column"
                          className="rounded p-1 text-ink-subtle hover:bg-surface-high hover:text-ink disabled:opacity-25"
                        >
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
