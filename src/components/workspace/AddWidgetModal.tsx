import { Plus } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { WIDGET_LIST, createDefaultWidgetData } from '../widgets/registry';
import type { WidgetType } from '../../types/workspace';

interface Props {
  open: boolean;
  onClose: () => void;
  onAddWidget: (type: WidgetType, title: string) => void;
}

export function AddWidgetModal({ open, onClose, onAddWidget }: Props) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add Workspace Module"
      subtitle="Select a structured widget from the NEXUS registry to insert into your canvas."
      maxWidthClass="max-w-2xl"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[62vh] overflow-y-auto pr-1">
        {WIDGET_LIST.map((entry) => {
          const Icon = entry.icon;
          return (
            <button
              key={entry.type}
              type="button"
              onClick={() => {
                onAddWidget(entry.type, entry.label);
                onClose();
              }}
              className="group flex items-start gap-3 rounded-lg border border-line bg-surface-dim p-3 text-left hover:border-accent/60 hover:bg-surface-high transition-colors"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-accent">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink group-hover:text-accent transition-colors">
                    {entry.label}
                  </span>
                  <Plus className="h-3.5 w-3.5 text-ink-subtle group-hover:text-accent shrink-0" />
                </div>
                <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                  {entry.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}

export { createDefaultWidgetData };
