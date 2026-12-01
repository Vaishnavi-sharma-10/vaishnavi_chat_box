import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Columns2,
  LayoutList,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { WIDGET_REGISTRY } from '../components/widgets/registry';
import { WidgetShell } from '../components/widgets/WidgetShell';
import { AddWidgetModal, createDefaultWidgetData } from '../components/workspace/AddWidgetModal';
import { ContextualAssistantPanel } from '../components/workspace/ContextualAssistantPanel';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import type { WidgetType } from '../types/workspace';
import { formatRelativeTime } from '../utils/format';

export function WorkspacePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    workspaces,
    renameWorkspace,
    deleteWorkspace,
    setWorkspaceLayoutMode,
    addWidget,
    updateWidgetData,
    updateWidgetTitle,
    updateWidgetSpan,
    moveWidget,
    reorderWidgets,
    removeWidget,
  } = useWorkspaceStore();
  const { settings } = useSettingsStore();

  const workspace = workspaces.find((w) => w.id === id);

  const [editingMeta, setEditingMeta] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [descDraft, setDescDraft] = useState('');
  const [addWidgetOpen, setAddWidgetOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(true);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  if (!workspace) {
    return (
      <div className="mx-auto max-w-xl px-6 py-20 text-center space-y-4">
        <h1 className="text-xl font-semibold text-ink">Workspace not found</h1>
        <p className="text-sm text-ink-muted">
          This workspace may have been deleted or cleared from local storage.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link
            to="/home"
            className="rounded-lg bg-accent-deep px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            Back to Home
          </Link>
          <Link
            to="/workspaces"
            className="rounded-lg border border-line bg-surface px-4 py-2 text-xs font-medium text-ink hover:bg-surface-high"
          >
            My Workspaces
          </Link>
        </div>
      </div>
    );
  }

  const startEditingMeta = () => {
    setNameDraft(workspace.name);
    setDescDraft(workspace.description);
    setEditingMeta(true);
  };

  const saveMeta = () => {
    renameWorkspace(workspace.id, nameDraft, descDraft);
    setEditingMeta(false);
  };

  const handleAddWidget = (type: WidgetType, title: string) => {
    const entry = WIDGET_REGISTRY[type];
    addWidget(
      workspace.id,
      type,
      title,
      createDefaultWidgetData(type),
      entry.defaultSpan
    );
  };

  const handleDeleteWorkspace = () => {
    deleteWorkspace(workspace.id);
    navigate('/workspaces');
  };

  const sortedWidgets = [...workspace.widgets].sort((a, b) => a.order - b.order);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-6 space-y-6"
    >
      {/* Workspace Navigation & Header */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-line">
        <div className="space-y-2 min-w-0 flex-1">
          <div className="flex items-center gap-2 font-mono text-xs text-ink-subtle">
            <Link
              to="/workspaces"
              className="inline-flex items-center gap-1 hover:text-ink transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Workspaces</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span>{workspace.category}</span>
            <span aria-hidden="true">·</span>
            <span>Saved locally ({formatRelativeTime(workspace.updatedAt)})</span>
          </div>

          {editingMeta ? (
            <div className="space-y-2 max-w-2xl pt-1">
              <input
                autoFocus
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                className="w-full rounded-lg border border-accent bg-surface-low px-3 py-1.5 text-xl font-bold text-ink focus:outline-none"
              />
              <input
                value={descDraft}
                onChange={(e) => setDescDraft(e.target.value)}
                placeholder="Workspace description..."
                className="w-full rounded-lg border border-line bg-surface-low px-3 py-1.5 text-xs text-ink-muted focus:border-accent focus:outline-none"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={saveMeta}
                  className="inline-flex items-center gap-1 rounded-md bg-accent-deep px-3 py-1 text-xs font-medium text-white"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Save</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingMeta(false)}
                  className="rounded-md px-3 py-1 text-xs text-ink-muted hover:bg-surface-high"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink truncate">
                  {workspace.name}
                </h1>
                <button
                  type="button"
                  onClick={startEditingMeta}
                  aria-label="Edit workspace details"
                  className="rounded-md p-1.5 text-ink-subtle hover:bg-surface-high hover:text-ink transition-colors"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-1 text-sm text-ink-muted max-w-2xl">
                {workspace.description}
              </p>
            </div>
          )}
        </div>

        {/* Workspace Action Bar */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center rounded-lg border border-line bg-surface-dim p-0.5">
            <button
              type="button"
              onClick={() => setWorkspaceLayoutMode(workspace.id, 'grid')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                workspace.layoutMode === 'grid'
                  ? 'bg-surface-high text-ink'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
              <span>Adaptive Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceLayoutMode(workspace.id, 'stack')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                workspace.layoutMode === 'stack'
                  ? 'bg-surface-high text-ink'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" />
              <span>Focused Stack</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setAddWidgetOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent-deep px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Widget</span>
          </button>

          <button
            type="button"
            onClick={() => setAssistantOpen(!assistantOpen)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              assistantOpen
                ? 'border-accent/50 bg-accent-soft text-accent'
                : 'border-line bg-surface text-ink-muted hover:text-ink'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Assistant</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (settings.general.confirmBeforeDelete) {
                setConfirmDeleteOpen(true);
              } else {
                handleDeleteWorkspace();
              }
            }}
            aria-label="Delete workspace"
            title="Delete workspace"
            className="rounded-lg border border-line bg-surface p-2 text-ink-subtle hover:border-danger/50 hover:text-danger transition-colors"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Canvas + Contextual Assistant Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className={assistantOpen ? 'xl:col-span-8' : 'xl:col-span-12'}>
          {sortedWidgets.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line-strong bg-surface-low p-12 text-center space-y-3">
              <h2 className="text-base font-semibold text-ink">This canvas is empty</h2>
              <p className="text-xs text-ink-muted max-w-md mx-auto leading-relaxed">
                Add structured widgets like a Task Board, Timeline, Notes, Budget, or Research Dossier—or ask the Workspace Assistant to assemble modules for you.
              </p>
              <button
                type="button"
                onClick={() => setAddWidgetOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent-deep px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add First Widget</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-12 gap-4 items-start">
              <AnimatePresence initial={false}>
                {sortedWidgets.map((widget, idx) => {
                  const entry = WIDGET_REGISTRY[widget.type];
                  if (!entry) return null;
                  const WidgetComponent = entry.Component as React.ComponentType<{
                    data: typeof widget.data;
                    workspace: typeof workspace;
                    onChange: (next: typeof widget.data) => void;
                  }>;

                  return (
                    <WidgetShell
                      key={widget.id}
                      widget={widget}
                      layoutMode={workspace.layoutMode}
                      canMoveUp={idx > 0}
                      canMoveDown={idx < sortedWidgets.length - 1}
                      onRename={(title) => updateWidgetTitle(workspace.id, widget.id, title)}
                      onSpanChange={(span) => updateWidgetSpan(workspace.id, widget.id, span)}
                      onMove={(dir) => moveWidget(workspace.id, widget.id, dir)}
                      onRemove={() => removeWidget(workspace.id, widget.id)}
                      onDragStart={(wid) => setDraggedId(wid)}
                      onDragOver={(e, wid) => {
                        e.preventDefault();
                        if (draggedId && draggedId !== wid) {
                          setDragOverId(wid);
                        }
                      }}
                      onDrop={(wid) => {
                        if (draggedId && draggedId !== wid) {
                          reorderWidgets(workspace.id, draggedId, wid);
                        }
                        setDraggedId(null);
                        setDragOverId(null);
                      }}
                      isDragTarget={dragOverId === widget.id}
                    >
                      <WidgetComponent
                        data={widget.data}
                        workspace={workspace}
                        onChange={(nextData) =>
                          updateWidgetData(workspace.id, widget.id, nextData)
                        }
                      />
                    </WidgetShell>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>

        {assistantOpen && (
          <div className="xl:col-span-4 xl:sticky xl:top-20 xl:max-h-[calc(100vh-6.5rem)] flex flex-col">
            <ContextualAssistantPanel
              workspace={workspace}
              onClose={() => setAssistantOpen(false)}
            />
          </div>
        )}
      </div>

      <AddWidgetModal
        open={addWidgetOpen}
        onClose={() => setAddWidgetOpen(false)}
        onAddWidget={handleAddWidget}
      />

      <ConfirmDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDeleteWorkspace}
        title="Delete Workspace"
        message={`Permanently delete "${workspace.name}" and all ${workspace.widgets.length} widgets inside it? This cannot be undone.`}
        confirmLabel="Delete Workspace"
        destructive
      />
    </motion.div>
  );
}
