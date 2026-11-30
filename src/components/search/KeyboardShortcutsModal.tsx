import { Modal } from '../ui/Modal';
import { useUIStore } from '../../store/useUIStore';

const SHORTCUTS = [
  { keys: '⌘ K / Ctrl K', description: 'Open global workspace search' },
  { keys: '⌘ Enter', description: 'Submit prompt & generate workspace' },
  { keys: '⌥ 1 – ⌥ 4', description: 'Populate prompt with starting pathway' },
  { keys: 'Esc', description: 'Close active dialog or search modal' },
];

export function KeyboardShortcutsModal() {
  const { shortcutsOpen, setShortcutsOpen } = useUIStore();

  return (
    <Modal
      open={shortcutsOpen}
      onClose={() => setShortcutsOpen(false)}
      title="Keyboard Shortcuts"
      subtitle="Navigate and orchestrate workspaces without leaving the keyboard."
      maxWidthClass="max-w-md"
    >
      <div className="divide-y divide-line border border-line rounded-lg overflow-hidden">
        {SHORTCUTS.map((item) => (
          <div
            key={item.keys}
            className="flex items-center justify-between gap-4 px-4 py-3 bg-surface-low"
          >
            <span className="text-sm text-ink-muted">{item.description}</span>
            <kbd className="rounded border border-line bg-surface-high px-2 py-1 font-mono text-xs text-ink whitespace-nowrap shrink-0">
              {item.keys}
            </kbd>
          </div>
        ))}
      </div>
    </Modal>
  );
}
