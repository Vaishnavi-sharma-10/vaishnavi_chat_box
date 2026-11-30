import { useEffect, type ReactNode } from 'react';
import { Sidebar } from '../sidebar/Sidebar';
import { TopBar } from './TopBar';
import { CommandSearchModal } from '../search/CommandSearchModal';
import { KeyboardShortcutsModal } from '../search/KeyboardShortcutsModal';
import { useUIStore } from '../../store/useUIStore';
import { useSettingsStore } from '../../store/useSettingsStore';

export function AppShell({ children }: { children: ReactNode }) {
  const { sidebarCollapsed, setShortcutsOpen } = useUIStore();
  const { settings } = useSettingsStore();

  useEffect(() => {
    const root = document.documentElement;
    if (settings.appearance.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.appearance.theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      if (!isInput && e.key === '?') {
        e.preventDefault();
        setShortcutsOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setShortcutsOpen]);

  return (
    <div
      className={`min-h-screen bg-canvas text-ink transition-[padding] duration-200 ${
        sidebarCollapsed ? 'lg:pl-[68px]' : 'lg:pl-[260px]'
      }`}
    >
      <Sidebar />
      <div className="flex min-h-screen flex-col">
        <TopBar />
        <main
          className={`flex-1 ${
            settings.appearance.density === 'compact' ? 'text-[13px]' : ''
          }`}
        >
          {children}
        </main>
      </div>
      <CommandSearchModal />
      <KeyboardShortcutsModal />
    </div>
  );
}
