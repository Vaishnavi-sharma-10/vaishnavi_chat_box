import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { TableData } from '../../types/workspace';
import { createId } from '../../utils/id';

interface Props {
  data: TableData;
  onChange: (next: TableData) => void;
}

export function TableWidget({ data, onChange }: Props) {
  const [newColName, setNewColName] = useState('');
  const [addingCol, setAddingCol] = useState(false);

  const updateCell = (rowId: string, colIdx: number, val: string) => {
    onChange({
      ...data,
      rows: data.rows.map((r) =>
        r.id === rowId
          ? { ...r, cells: r.cells.map((c, idx) => (idx === colIdx ? val : c)) }
          : r
      ),
    });
  };

  const addRow = () => {
    onChange({
      ...data,
      rows: [
        ...data.rows,
        { id: createId('row'), cells: data.columns.map(() => '') },
      ],
    });
  };

  const deleteRow = (rowId: string) => {
    onChange({
      ...data,
      rows: data.rows.filter((r) => r.id !== rowId),
    });
  };

  const handleAddColumn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    onChange({
      columns: [...data.columns, newColName.trim()],
      rows: data.rows.map((r) => ({ ...r, cells: [...r.cells, ''] })),
    });
    setNewColName('');
    setAddingCol(false);
  };

  return (
    <div className="space-y-2.5">
      <div className="overflow-x-auto rounded-lg border border-line bg-surface-dim">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-line bg-surface">
              {data.columns.map((col, idx) => (
                <th
                  key={`${col}_${idx}`}
                  className="px-3 py-2 font-mono text-[11px] font-semibold text-ink-muted whitespace-nowrap"
                >
                  {col}
                </th>
              ))}
              <th className="w-10 px-2 py-2" aria-label="Row actions" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.rows.length === 0 && (
              <tr>
                <td
                  colSpan={data.columns.length + 1}
                  className="px-3 py-5 text-center text-xs text-ink-subtle"
                >
                  No rows yet. Add a row below.
                </td>
              </tr>
            )}
            {data.rows.map((row) => (
              <tr key={row.id} className="hover:bg-surface/60 transition-colors">
                {data.columns.map((_, colIdx) => (
                  <td key={colIdx} className="px-2 py-1.5">
                    <input
                      value={row.cells[colIdx] ?? ''}
                      onChange={(e) => updateCell(row.id, colIdx, e.target.value)}
                      placeholder="—"
                      className="w-full min-w-[90px] rounded bg-transparent px-1.5 py-1 text-xs text-ink tabular-nums placeholder:text-ink-subtle focus:bg-surface focus:outline-none focus:ring-1 focus:ring-accent"
                    />
                  </td>
                ))}
                <td className="px-2 py-1.5 text-right">
                  <button
                    type="button"
                    onClick={() => deleteRow(row.id)}
                    aria-label="Delete row"
                    className="rounded p-1 text-ink-subtle hover:bg-surface-high hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={addRow}
          className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-dim px-3 py-1.5 text-xs font-medium text-ink-muted hover:border-line-strong hover:text-ink transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Row</span>
        </button>

        {addingCol ? (
          <form onSubmit={handleAddColumn} className="flex items-center gap-1.5">
            <input
              autoFocus
              value={newColName}
              onChange={(e) => setNewColName(e.target.value)}
              placeholder="Column name..."
              className="rounded border border-line bg-surface-dim px-2.5 py-1 text-xs text-ink focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              className="rounded bg-accent-deep px-2.5 py-1 text-xs font-medium text-white"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => setAddingCol(false)}
              className="rounded px-2 py-1 text-xs text-ink-muted hover:bg-surface-high"
            >
              Cancel
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setAddingCol(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-dim px-3 py-1.5 text-xs font-medium text-ink-muted hover:border-line-strong hover:text-ink transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Column</span>
          </button>
        )}
      </div>
    </div>
  );
}
