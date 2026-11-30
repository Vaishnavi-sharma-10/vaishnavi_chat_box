import { LayoutGrid } from 'lucide-react';
import type { Workspace } from '../../types/workspace';
import { formatRelativeTime } from '../../utils/format';

interface WorkspacePreviewCardProps {
  workspace: Workspace;
  index: number;
  onClick: () => void;
}

function PreviewSchematic({ workspace }: { workspace: Workspace }) {
  if (workspace.previewKind === 'design') {
    return (
      <div className="h-28 rounded-lg border border-line bg-surface-dim p-3 flex flex-col justify-between">
        <div className="flex items-center justify-between font-mono text-[10px] text-ink-subtle">
          <span>Execution Grid</span>
          <span className="tabular-nums">{workspace.widgets.length} modules</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <div className="h-9 rounded border border-line bg-surface flex items-center justify-center">
            <span className="w-7 h-1.5 rounded bg-accent/50" />
          </div>
          <div className="h-9 rounded border border-line bg-surface flex flex-col items-center justify-center gap-1">
            <span className="w-6 h-1.5 rounded bg-ice/60" />
            <span className="w-4 h-1 rounded bg-line-strong" />
          </div>
          <div className="h-9 rounded border border-accent/30 bg-surface-high flex items-center justify-center">
            <LayoutGrid className="h-3.5 w-3.5 text-accent" />
          </div>
        </div>
        <div className="flex items-center justify-between font-mono text-[10px] text-ink-subtle">
          <span>{workspace.category}</span>
          <span className="text-accent">Board + Budget</span>
        </div>
      </div>
    );
  }

  if (workspace.previewKind === 'knowledge') {
    return (
      <div className="h-28 rounded-lg border border-line bg-surface-dim p-3 flex flex-col justify-between">
        <div className="flex items-center justify-between font-mono text-[10px] text-ink-subtle">
          <span>Research Matrix</span>
          <span className="text-ice tabular-nums">{workspace.widgets.length} modules</span>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-ice" />
            <div className="h-1.5 rounded bg-surface-highest w-3/4" />
          </div>
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            <div className="h-1.5 rounded bg-surface-highest w-1/2" />
          </div>
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-ink-subtle" />
            <div className="h-1.5 rounded bg-surface-highest w-2/3" />
          </div>
        </div>
        <div className="flex items-center justify-between font-mono text-[10px] text-ink-subtle">
          <span>{workspace.category}</span>
          <span className="text-ice">Citations & Notes</span>
        </div>
      </div>
    );
  }

  if (workspace.previewKind === 'prototype') {
    return (
      <div className="h-28 rounded-lg border border-line bg-surface-dim p-3 flex flex-col justify-between">
        <div className="flex items-center justify-between font-mono text-[10px] text-ink-subtle">
          <span>Editorial Frame</span>
          <span className="tabular-nums">{workspace.widgets.length} modules</span>
        </div>
        <div className="rounded border border-line bg-surface p-2 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="h-1.5 w-10 rounded bg-accent/50" />
            <div className="flex gap-1">
              <span className="h-1.5 w-3 rounded bg-line-strong" />
              <span className="h-1.5 w-3 rounded bg-line-strong" />
            </div>
          </div>
          <div className="h-6 rounded bg-surface-high flex items-center justify-center font-mono text-[10px] text-ink-subtle">
            Document + Matrix
          </div>
        </div>
        <div className="flex items-center justify-between font-mono text-[10px] text-ink-subtle">
          <span>{workspace.category}</span>
          <span className="text-accent">Structured Canvas</span>
        </div>
      </div>
    );
  }

  // strategy or adaptive
  return (
    <div className="h-28 rounded-lg border border-line bg-surface-dim p-3 flex flex-col justify-between">
      <div className="flex items-center justify-between font-mono text-[10px] text-ink-subtle">
        <span>Benchmark Composition</span>
        <span className="tabular-nums">{workspace.widgets.length} modules</span>
      </div>
      <div className="flex items-end justify-between gap-2 h-11 px-1">
        <div className="w-1/4 rounded-t bg-surface-high h-1/2" />
        <div className="w-1/4 rounded-t bg-surface-high h-3/4" />
        <div className="w-1/4 rounded-t bg-accent-deep/75 h-full" />
        <div className="w-1/4 rounded-t bg-ice/55 h-2/3" />
      </div>
      <div className="flex items-center justify-between font-mono text-[10px] text-ink-subtle">
        <span>{workspace.category}</span>
        <span className="text-ice">Analysis + Plan</span>
      </div>
    </div>
  );
}

export function WorkspacePreviewCard({
  workspace,
  index,
  onClick,
}: WorkspacePreviewCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex flex-col justify-between rounded-xl border border-line bg-surface p-4 text-left hover:border-line-strong hover:bg-surface-high/60 transition-all"
    >
      <div className="w-full space-y-3">
        <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-ink-subtle pb-2 border-b border-line">
          <span className="text-accent font-medium truncate">{workspace.category}</span>
          <span className="tabular-nums shrink-0">
            {String(index + 1).padStart(2, '0')}
          </span>
        </div>

        <PreviewSchematic workspace={workspace} />

        <div>
          <h3 className="text-[15px] font-semibold text-ink group-hover:text-accent transition-colors truncate">
            {workspace.name}
          </h3>
          <p className="mt-1 text-xs text-ink-muted line-clamp-2 leading-relaxed">
            {workspace.description}
          </p>
        </div>
      </div>

      <div className="mt-4 pt-2.5 border-t border-line w-full flex items-center justify-between gap-2 font-mono text-[11px] text-ink-subtle">
        <span>Modified {formatRelativeTime(workspace.updatedAt)}</span>
        <span className="text-ink-muted tabular-nums">
          {workspace.widgets.length} widget{workspace.widgets.length === 1 ? '' : 's'}
        </span>
      </div>
    </button>
  );
}
