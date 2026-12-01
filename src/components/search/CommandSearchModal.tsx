import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  FolderKanban,
  Home,
  MessageSquare,
  Plus,
  Search,
  Settings,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useChatStore } from '../../store/useChatStore';
import { useUIStore } from '../../store/useUIStore';
import { formatRelativeTime } from '../../utils/format';

export function CommandSearchModal() {
  const navigate = useNavigate();
  const { searchOpen, setSearchOpen } = useUIStore();
  const { workspaces, createBlankWorkspace } = useWorkspaceStore();
  const { conversations, createConversation } = useChatStore();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(!searchOpen);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [searchOpen, setSearchOpen]);

  useEffect(() => {
    if (searchOpen) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [searchOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();

    const matchedChats = conversations
      .filter((conv) => {
        if (!q) return true;
        return (
          conv.title.toLowerCase().includes(q) ||
          conv.messages.some((m) => m.content.toLowerCase().includes(q))
        );
      })
      .slice(0, 6)
      .map((conv) => ({
        id: conv.id,
        kind: 'chat' as const,
        title: conv.title,
        subtitle:
          conv.messages[conv.messages.length - 1]?.content.slice(0, 80) ||
          'Empty conversation',
        meta: `Chat · ${formatRelativeTime(conv.updatedAt)}`,
        action: () => navigate(`/chat/${conv.id}`),
      }));

    const matchedWorkspaces = workspaces
      .filter((ws) => !ws.archived)
      .filter((ws) => {
        if (!q) return true;
        return (
          ws.name.toLowerCase().includes(q) ||
          ws.description.toLowerCase().includes(q) ||
          ws.category.toLowerCase().includes(q) ||
          ws.widgets.some((w) => w.title.toLowerCase().includes(q))
        );
      })
      .map((ws) => ({
        id: ws.id,
        kind: 'workspace' as const,
        title: ws.name,
        subtitle: ws.description,
        meta: `${ws.category} · ${formatRelativeTime(ws.updatedAt)}`,
        action: () => navigate(`/workspace/${ws.id}`),
      }));

    const navActions = [
      {
        id: 'act_new_chat',
        kind: 'action' as const,
        title: 'Start New AI Chat',
        subtitle: 'Open a fresh conversation with NEXUS AI',
        meta: 'Chat Action',
        icon: 'chat' as const,
        action: () => {
          const conv = createConversation();
          navigate(`/chat/${conv.id}`);
        },
      },
      {
        id: 'nav_home',
        kind: 'action' as const,
        title: 'Go to Home Canvas',
        subtitle: 'Open prompt composer and recent workspaces',
        meta: 'Navigation',
        icon: 'home' as const,
        action: () => navigate('/home'),
      },
      {
        id: 'nav_discover',
        kind: 'action' as const,
        title: 'Browse Discover Templates',
        subtitle: 'Explore curated workspace starting points',
        meta: 'Navigation',
        icon: 'discover' as const,
        action: () => navigate('/discover'),
      },
      {
        id: 'nav_workspaces',
        kind: 'action' as const,
        title: 'Open My Workspaces',
        subtitle: 'Manage, sort, rename, or archive workspaces',
        meta: 'Navigation',
        icon: 'workspaces' as const,
        action: () => navigate('/workspaces'),
      },
      {
        id: 'nav_settings',
        kind: 'action' as const,
        title: 'Open Settings',
        subtitle: 'Theme, density, profile, and local storage',
        meta: 'Preferences',
        icon: 'settings' as const,
        action: () => navigate('/settings'),
      },
      {
        id: 'act_new',
        kind: 'action' as const,
        title: q ? `Create blank workspace "${query.trim()}"` : 'Create Blank Workspace',
        subtitle: 'Start an empty canvas and add widgets manually',
        meta: 'Action',
        icon: 'new' as const,
        action: () => {
          const ws = createBlankWorkspace(q ? query.trim() : 'Untitled Workspace');
          navigate(`/workspace/${ws.id}`);
        },
      },
    ].filter((a) => !q || a.title.toLowerCase().includes(q) || a.subtitle.toLowerCase().includes(q));

    return [...matchedChats, ...matchedWorkspaces, ...navActions];
  }, [query, conversations, workspaces, navigate, createBlankWorkspace, createConversation]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setSearchOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => (results.length ? (i + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      results[selectedIndex].action();
      setSearchOpen(false);
    }
  };

  return (
    <AnimatePresence>
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Search workspaces and commands"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setSearchOpen(false)}
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            onKeyDown={handleKeyDown}
            className="relative z-10 w-full max-w-xl rounded-xl border border-line-strong bg-surface shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
              <Search className="h-4 w-4 text-ink-subtle shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                placeholder="Search chats, workspaces, modules, or actions..."
                className="w-full bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
              />
              <kbd className="rounded bg-surface-high px-1.5 py-0.5 font-mono text-[11px] text-ink-muted">
                ESC
              </kbd>
            </div>

            <div className="max-h-[54vh] overflow-y-auto divide-y divide-line">
              {results.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-ink-muted">
                  No matching chats, workspaces, or commands found.
                </div>
              ) : (
                results.map((item, idx) => {
                  const active = idx === selectedIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => {
                        item.action();
                        setSearchOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-4 px-4 py-3 text-left transition-colors ${
                        active ? 'bg-surface-high' : 'hover:bg-surface-low'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line bg-surface-dim text-ink-muted">
                          {item.kind === 'chat' ? (
                            <MessageSquare className="h-4 w-4 text-ice" />
                          ) : item.kind === 'workspace' ? (
                            <FolderKanban className="h-4 w-4 text-accent" />
                          ) : item.icon === 'chat' ? (
                            <MessageSquare className="h-4 w-4 text-ice" />
                          ) : item.icon === 'home' ? (
                            <Home className="h-4 w-4" />
                          ) : item.icon === 'discover' ? (
                            <Compass className="h-4 w-4" />
                          ) : item.icon === 'settings' ? (
                            <Settings className="h-4 w-4" />
                          ) : item.icon === 'new' ? (
                            <Plus className="h-4 w-4 text-ice" />
                          ) : (
                            <FolderKanban className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-ink truncate">{item.title}</div>
                          <div className="text-xs text-ink-muted truncate">{item.subtitle}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-[11px] text-ink-subtle whitespace-nowrap">
                          {item.meta}
                        </span>
                        {active && <ArrowRight className="h-3.5 w-3.5 text-accent" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-line bg-surface-dim px-4 py-2 text-[11px] font-mono text-ink-subtle">
              <span>↑↓ Navigate · Enter Open</span>
              <span>⌘K Toggle Search</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
