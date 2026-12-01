import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Archive,
  ArchiveRestore,
  ArrowUpRight,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import type { Workspace } from '../types/workspace';
import { formatRelativeTime } from '../utils/format';

type SortOption = 'updated' | 'name' | 'widgets';
type ArchiveFilter = 'active' | 'archived' | 'all';

export function MyWorkspacesPage() {
  const navigate = useNavigate();
  const {
    workspaces,
    createBlankWorkspace,
    renameWorkspace,
    toggleArchiveWorkspace,
    deleteWorkspace,
  } = useWorkspaceStore();
  const { settings } = useSettingsStore();

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [archiveFilter, setArchiveFilter] = useState<ArchiveFilter>('active');
  const [sortBy, setSortBy] = useState<SortOption>('updated');

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const [renameTarget, setRenameTarget] = useState<Workspace | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameDesc, setRenameDesc] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<Workspace | null>(null);

  const categories = useMemo(() => {
    const set = new Set(workspaces.map((w) => w.category));
    return ['All', ...Array.from(set)];
  }, [workspaces]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return workspaces
      .filter((ws) => {
        if (archiveFilter === 'active' && ws.archived) return false;
        if (archiveFilter === 'archived' && !ws.archived) return false;
        if (categoryFilter !== 'All' && ws.category !== categoryFilter) return false;
        if (!q) return true;
        return (
          ws.name.toLowerCase().includes(q) ||
          ws.description.toLowerCase().includes(q) ||
          ws.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'widgets') return b.widgets.length - a.widgets.length;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [workspaces, archiveFilter, categoryFilter, query, sortBy]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const ws = createBlankWorkspace(
      newName.trim() || 'Untitled Workspace',
      newDesc.trim() || 'Custom adaptive workspace.'
    );
    setNewName('');
    setNewDesc('');
    setCreateOpen(false);
    navigate(`/workspace/${ws.id}`);
  };

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget) return;
    renameWorkspace(renameTarget.id, renameValue, renameDesc);
    setRenameTarget(null);
  };

  const requestDelete = (ws: Workspace) => {
    if (settings.general.confirmBeforeDelete) {
      setDeleteTarget(ws);
    } else {
      deleteWorkspace(ws.id);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-10 py-8 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-line">
        <div>
          <p className="font-mono text-xs text-ice mb-2">Workspace Directory</p>
          <h1 className="text-3xl font-bold tracking-tight text-ink">My Workspaces</h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Search, organize, rename, or archive your adaptive workspaces.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/home')}
            className="rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink-muted hover:text-ink transition-colors whitespace-nowrap"
          >
            Generate with Prompt
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent-deep px-4 py-2 text-xs font-semibold text-white hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Workspace</span>
          </button>
        </div>
      </div>

      {/* Search, Filter, Sort Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search workspaces..."
              className="w-full rounded-lg border border-line bg-surface pl-9 pr-3 py-2 text-xs text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
            />
          </div>

          <div className="inline-flex items-center rounded-lg border border-line bg-surface-dim p-0.5">
            {(['active', 'archived', 'all'] as ArchiveFilter[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setArchiveFilter(tab)}
                className={`px-3 py-1.5 rounded-md font-mono text-xs capitalize transition-colors ${
                  archiveFilter === tab
                    ? 'bg-surface-high text-ink font-medium'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="rounded-lg border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort workspaces"
            className="rounded-lg border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
          >
            <option value="updated">Sort: Recently Modified</option>
            <option value="name">Sort: Name (A–Z)</option>
            <option value="widgets">Sort: Most Modules</option>
          </select>
        </div>
      </div>

      {/* Workspace List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-surface-low p-12 text-center space-y-3">
          <h2 className="text-base font-semibold text-ink">No workspaces found</h2>
          <p className="text-xs text-ink-muted">
            Adjust your search or create a new workspace to get started.
          </p>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent-deep px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create Workspace</span>
          </button>
        </div>
      ) : (
        <div className="divide-y divide-line rounded-xl border border-line bg-surface overflow-hidden">
          {filtered.map((ws) => (
            <div
              key={ws.id}
              className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-5 py-4 hover:bg-surface-high/40 transition-colors"
            >
              <button
                type="button"
                onClick={() => navigate(`/workspace/${ws.id}`)}
                className="flex-1 min-w-0 text-left group"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-base font-semibold text-ink group-hover:text-accent transition-colors truncate">
                    {ws.name}
                  </span>
                  {ws.archived && (
                    <span className="font-mono text-[10px] text-ink-subtle">
                      · Archived
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-ink-muted line-clamp-1">
                  {ws.description}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[11px] text-ink-subtle tabular-nums">
                  <span className="text-accent">{ws.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {ws.widgets.length} module{ws.widgets.length === 1 ? '' : 's'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Updated {formatRelativeTime(ws.updatedAt)}</span>
                </div>
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate(`/workspace/${ws.id}`)}
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-dim px-3 py-1.5 text-xs font-medium text-ink hover:border-line-strong transition-colors"
                >
                  <span>Open</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setRenameTarget(ws);
                    setRenameValue(ws.name);
                    setRenameDesc(ws.description);
                  }}
                  title="Rename workspace"
                  aria-label={`Rename ${ws.name}`}
                  className="rounded-lg border border-line bg-surface-dim p-2 text-ink-muted hover:text-ink transition-colors"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => toggleArchiveWorkspace(ws.id)}
                  title={ws.archived ? 'Restore workspace' : 'Archive workspace'}
                  aria-label={ws.archived ? `Restore ${ws.name}` : `Archive ${ws.name}`}
                  className="rounded-lg border border-line bg-surface-dim p-2 text-ink-muted hover:text-ink transition-colors"
                >
                  {ws.archived ? (
                    <ArchiveRestore className="h-3.5 w-3.5" />
                  ) : (
                    <Archive className="h-3.5 w-3.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => requestDelete(ws)}
                  title="Delete workspace"
                  aria-label={`Delete ${ws.name}`}
                  className="rounded-lg border border-line bg-surface-dim p-2 text-ink-muted hover:border-danger/40 hover:text-danger transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Blank Workspace Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Blank Workspace"
        subtitle="Create an empty workspace and add custom widgets."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink-muted mb-1.5">
              Name
            </label>
            <input
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., Q4 Architecture Review"
              className="w-full rounded-lg border border-line bg-surface-low px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-muted mb-1.5">
              Description
            </label>
            <input
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Short summary of goals..."
              className="w-full rounded-lg border border-line bg-surface-low px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-lg border border-line bg-surface-high px-4 py-2 text-xs font-medium text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-accent-deep px-4 py-2 text-xs font-semibold text-white"
            >
              Create
            </button>
          </div>
        </form>
      </Modal>

      {/* Rename Modal */}
      <Modal
        open={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        title="Rename Workspace"
      >
        <form onSubmit={handleRenameSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink-muted mb-1.5">
              Workspace Name
            </label>
            <input
              autoFocus
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="w-full rounded-lg border border-line bg-surface-low px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-muted mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              value={renameDesc}
              onChange={(e) => setRenameDesc(e.target.value)}
              className="w-full rounded-lg border border-line bg-surface-low px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none resize-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRenameTarget(null)}
              className="rounded-lg border border-line bg-surface-high px-4 py-2 text-xs font-medium text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-accent-deep px-4 py-2 text-xs font-semibold text-white"
            >
              Save Changes
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteWorkspace(deleteTarget.id);
        }}
        title="Delete Workspace"
        message={
          deleteTarget
            ? `Permanently delete "${deleteTarget.name}"? All widgets and notes inside it will be removed from local storage.`
            : ''
        }
        confirmLabel="Delete"
        destructive
      />
    </motion.div>
  );
}
