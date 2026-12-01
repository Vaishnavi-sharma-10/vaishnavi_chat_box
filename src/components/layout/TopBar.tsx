import { Link, useLocation, useParams } from 'react-router-dom';
import { Menu, Search } from 'lucide-react';
import { useUIStore } from '../../store/useUIStore';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useChatStore } from '../../store/useChatStore';

export function TopBar() {
  const location = useLocation();
  const { id } = useParams();
  const { setMobileNavOpen, setSearchOpen } = useUIStore();
  const { workspaces } = useWorkspaceStore();
  const { conversations } = useChatStore();

  const isChatRoute = location.pathname === '/' || location.pathname.startsWith('/chat');
  const currentWorkspace =
    !isChatRoute && id ? workspaces.find((w) => w.id === id) : undefined;
  const currentChat =
    isChatRoute && id ? conversations.find((c) => c.id === id) : undefined;

  let sectionTitle = 'AI Chat';
  if (location.pathname === '/' || location.pathname === '/chat') sectionTitle = 'AI Chat';
  else if (currentChat) sectionTitle = currentChat.title;
  else if (location.pathname === '/home') sectionTitle = 'Main Canvas';
  else if (location.pathname === '/discover') sectionTitle = 'Discover';
  else if (location.pathname === '/workspaces') sectionTitle = 'My Workspaces';
  else if (location.pathname === '/settings') sectionTitle = 'Settings';
  else if (currentWorkspace) sectionTitle = currentWorkspace.name;

  return (
    <header className="sticky top-0 z-20 h-14 border-b border-line bg-surface-dim/90 backdrop-blur-md px-4 md:px-6 flex items-center justify-between gap-8">
      {/* Zone 1: Mobile trigger + Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0 shrink-0">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation"
          className="lg:hidden rounded-md p-2 text-ink-muted hover:bg-surface-high hover:text-ink transition-colors"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-2 text-xs font-mono min-w-0">
          <Link
            to="/"
            className="font-semibold tracking-tight text-ink-muted hover:text-ink transition-colors whitespace-nowrap shrink-0"
          >
            NEXUS
          </Link>
          <span className="text-ink-subtle" aria-hidden="true">
            /
          </span>
          <span className="text-ink font-medium truncate max-w-[180px] sm:max-w-[300px]">
            {sectionTitle}
          </span>
        </div>
      </div>

      {/* Zone 2: Concise navigation links */}
      <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-ink-muted">
        <Link
          to="/"
          className={`whitespace-nowrap shrink-0 transition-colors ${
            isChatRoute ? 'text-ink' : 'hover:text-ink'
          }`}
        >
          Chat
        </Link>
        <Link
          to="/home"
          className={`whitespace-nowrap shrink-0 transition-colors ${
            location.pathname === '/home' ? 'text-ink' : 'hover:text-ink'
          }`}
        >
          Home
        </Link>
        <Link
          to="/discover"
          className={`whitespace-nowrap shrink-0 transition-colors ${
            location.pathname === '/discover' ? 'text-ink' : 'hover:text-ink'
          }`}
        >
          Discover
        </Link>
        <Link
          to="/workspaces"
          className={`whitespace-nowrap shrink-0 transition-colors ${
            location.pathname === '/workspaces' ? 'text-ink' : 'hover:text-ink'
          }`}
        >
          Workspaces
        </Link>
        <Link
          to="/settings"
          className={`whitespace-nowrap shrink-0 transition-colors ${
            location.pathname === '/settings' ? 'text-ink' : 'hover:text-ink'
          }`}
        >
          Settings
        </Link>
      </nav>

      {/* Zone 3: Primary Search action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted hover:border-line-strong hover:text-ink transition-colors whitespace-nowrap shrink-0"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Quick Open</span>
          <kbd className="hidden sm:inline font-mono text-[10px] text-ink-subtle">⌘K</kbd>
        </button>
      </div>
    </header>
  );
}
