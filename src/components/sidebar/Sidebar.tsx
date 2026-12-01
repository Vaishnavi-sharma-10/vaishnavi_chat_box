import { useMemo, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Compass,
  FolderKanban,
  Home,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { NexusLogo } from '../ui/NexusLogo';
import { Modal } from '../ui/Modal';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { useChatStore } from '../../store/useChatStore';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useUIStore } from '../../store/useUIStore';
import type { Conversation } from '../../chat/types/chat';

interface SidebarContentProps {
  collapsed: boolean;
  onCloseMobile?: () => void;
  onOpenNewWorkspaceModal: () => void;
  onRequestRenameChat: (conv: Conversation) => void;
  onRequestDeleteChat: (conv: Conversation) => void;
}

function SidebarContent({
  collapsed,
  onCloseMobile,
  onOpenNewWorkspaceModal,
  onRequestRenameChat,
  onRequestDeleteChat,
}: SidebarContentProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { workspaces } = useWorkspaceStore();
  const { conversations, createConversation } = useChatStore();
  const { settings } = useSettingsStore();
  const { setSearchOpen, toggleSidebarCollapsed } = useUIStore();
  const [chatQuery, setChatQuery] = useState('');
  const [showChatFilter, setShowChatFilter] = useState(false);

  const recentWorkspaces = workspaces.filter((ws) => !ws.archived).slice(0, 5);

  const filteredChats = useMemo(() => {
    const q = chatQuery.trim().toLowerCase();
    const list = q
      ? conversations.filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.messages.some((m) => m.content.toLowerCase().includes(q))
        )
      : conversations;
    return list.slice(0, 8);
  }, [conversations, chatQuery]);

  const navItems = [
    { to: '/', label: 'Chat', icon: MessageSquare, isChat: true },
    { to: '/home', label: 'Home', icon: Home, isChat: false },
    { to: '/discover', label: 'Discover', icon: Compass, isChat: false },
    { to: '/workspaces', label: 'My Workspaces', icon: FolderKanban, isChat: false },
    { to: '/settings', label: 'Settings', icon: Settings, isChat: false },
  ];

  const handleNewChat = () => {
    const conv = createConversation();
    onCloseMobile?.();
    navigate(`/chat/${conv.id}`);
  };

  return (
    <div className="flex h-full flex-col justify-between bg-surface-dim border-r border-line select-none">
      <div className="flex flex-col flex-1 min-h-0 overflow-y-auto">
        {/* Brand Header */}
        <div className="flex items-center justify-between px-4 h-14 border-b border-line shrink-0">
          <button
            type="button"
            onClick={() => {
              navigate('/');
              onCloseMobile?.();
            }}
            className="flex items-center gap-2.5 text-left min-w-0"
          >
            <NexusLogo className="h-7 w-7 shrink-0" />
            {!collapsed && (
              <span className="text-[15px] font-bold tracking-tight text-ink whitespace-nowrap">
                NEXUS
              </span>
            )}
          </button>

          {onCloseMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              className="rounded-md p-1.5 text-ink-subtle hover:bg-surface-high hover:text-ink transition-colors lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:inline-flex rounded-md p-1.5 text-ink-subtle hover:bg-surface-high hover:text-ink transition-colors"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {/* Quick Open Search */}
        <div className="px-3 pt-3 pb-2">
          <button
            type="button"
            onClick={() => {
              setSearchOpen(true);
              onCloseMobile?.();
            }}
            title="Search chats & workspaces (⌘K)"
            className={`w-full flex items-center ${
              collapsed ? 'justify-center px-0' : 'justify-between px-3'
            } py-2 rounded-lg border border-line bg-surface-low text-ink-muted hover:text-ink hover:border-line-strong hover:bg-surface transition-colors`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <Search className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
              {!collapsed && <span className="text-xs truncate">Search</span>}
            </span>
            {!collapsed && (
              <kbd className="rounded bg-surface-high px-1.5 py-0.5 font-mono text-[10px] text-ink-subtle">
                ⌘K
              </kbd>
            )}
          </button>
        </div>

        {/* Primary Navigation */}
        <div className="px-3 py-1.5">
          {!collapsed && (
            <div className="px-2 pb-1 text-[11px] font-medium text-ink-subtle">
              Navigation
            </div>
          )}
          <nav className="flex flex-col gap-0.5" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.isChat
                ? location.pathname === '/' || location.pathname.startsWith('/chat')
                : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onCloseMobile}
                  title={collapsed ? item.label : undefined}
                  className={`relative flex items-center ${
                    collapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5'
                  } py-2 rounded-md text-[13px] font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-surface-high text-ink'
                      : 'text-ink-muted hover:bg-surface hover:text-ink'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-accent' : 'text-ink-subtle'
                    }`}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Recent Chats */}
        <div className="px-3 pt-2.5 pb-2 border-t border-line/70 mt-1.5">
          <div
            className={`flex items-center ${
              collapsed ? 'justify-center' : 'justify-between px-2'
            } pb-1.5`}
          >
            {!collapsed && (
              <span className="text-[11px] font-medium text-ink-subtle">
                Recent Chats
              </span>
            )}
            <div className="flex items-center gap-0.5">
              {!collapsed && conversations.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setShowChatFilter((v) => !v);
                    if (showChatFilter) setChatQuery('');
                  }}
                  title="Filter conversations"
                  aria-label="Filter conversations"
                  className={`rounded p-1 transition-colors ${
                    showChatFilter
                      ? 'bg-surface-high text-accent'
                      : 'text-ink-subtle hover:bg-surface-high hover:text-ink'
                  }`}
                >
                  <Search className="h-3 w-3" />
                </button>
              )}
              <button
                type="button"
                onClick={handleNewChat}
                title="New Chat"
                aria-label="New Chat"
                className="rounded p-1 text-ink-subtle hover:bg-surface-high hover:text-ink transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {!collapsed && showChatFilter && (
            <div className="px-1 pb-2">
              <input
                autoFocus
                value={chatQuery}
                onChange={(e) => setChatQuery(e.target.value)}
                placeholder="Search chats..."
                className="w-full rounded-md border border-line bg-surface-low px-2.5 py-1 text-xs text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
              />
            </div>
          )}

          <div className="flex flex-col gap-0.5">
            {filteredChats.map((conv) => {
              const path = `/chat/${conv.id}`;
              const isActive = location.pathname === path;
              return (
                <div
                  key={conv.id}
                  className={`group flex items-center justify-between gap-1 rounded-md transition-colors ${
                    isActive
                      ? 'bg-surface-high text-ink font-medium'
                      : 'text-ink-muted hover:bg-surface hover:text-ink'
                  }`}
                >
                  <NavLink
                    to={path}
                    onClick={onCloseMobile}
                    title={conv.title}
                    className={`flex items-center ${
                      collapsed ? 'justify-center px-0 w-full' : 'gap-2 px-2.5 flex-1 min-w-0'
                    } py-1.5 text-[13px]`}
                  >
                    <MessageSquare
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isActive ? 'text-ice' : 'text-ink-subtle group-hover:text-ice'
                      }`}
                    />
                    {!collapsed && <span className="truncate">{conv.title}</span>}
                  </NavLink>

                  {!collapsed && (
                    <div className="flex items-center gap-0.5 pr-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                      <button
                        type="button"
                        onClick={() => onRequestRenameChat(conv)}
                        aria-label={`Rename ${conv.title}`}
                        className="rounded p-1 text-ink-subtle hover:bg-surface-highest hover:text-ink"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDeleteChat(conv)}
                        aria-label={`Delete ${conv.title}`}
                        className="rounded p-1 text-ink-subtle hover:bg-surface-highest hover:text-danger"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {filteredChats.length === 0 && !collapsed && (
              <p className="px-2.5 py-1.5 text-xs text-ink-subtle">
                {chatQuery.trim() ? 'No matching chats.' : 'No conversations yet.'}
              </p>
            )}
          </div>
        </div>

        {/* Recent Workspaces */}
        <div className="px-3 pt-2.5 pb-2 border-t border-line/70 mt-1.5">
          <div
            className={`flex items-center ${
              collapsed ? 'justify-center' : 'justify-between px-2'
            } pb-1.5`}
          >
            {!collapsed && (
              <span className="text-[11px] font-medium text-ink-subtle">
                Recent Workspaces
              </span>
            )}
            <button
              type="button"
              onClick={onOpenNewWorkspaceModal}
              title="New workspace"
              aria-label="Create new workspace"
              className="rounded p-1 text-ink-subtle hover:bg-surface-high hover:text-ink transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-col gap-0.5">
            {recentWorkspaces.map((ws, index) => {
              const path = `/workspace/${ws.id}`;
              const isActive = location.pathname === path;
              return (
                <NavLink
                  key={ws.id}
                  to={path}
                  onClick={onCloseMobile}
                  title={ws.name}
                  className={`group flex items-center ${
                    collapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5'
                  } py-1.5 rounded-md text-[13px] transition-colors ${
                    isActive
                      ? 'bg-surface-high text-ink font-medium'
                      : 'text-ink-muted hover:bg-surface hover:text-ink'
                  }`}
                >
                  <span
                    className={`font-mono text-[11px] tabular-nums shrink-0 ${
                      isActive ? 'text-accent' : 'text-ink-subtle group-hover:text-accent'
                    }`}
                  >
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  {!collapsed && <span className="truncate">{ws.name}</span>}
                </NavLink>
              );
            })}
            {recentWorkspaces.length === 0 && !collapsed && (
              <p className="px-2.5 py-1.5 text-xs text-ink-subtle">
                No active workspaces yet.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Account Footer */}
      <div className="border-t border-line p-2.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            navigate('/settings');
            onCloseMobile?.();
          }}
          title="Profile & Settings"
          className={`w-full flex items-center ${
            collapsed ? 'justify-center' : 'justify-between'
          } gap-2.5 rounded-lg p-1.5 hover:bg-surface transition-colors text-left`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-deep text-white">
              <User className="h-4 w-4" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-ink truncate">
                  {settings.profile.name}
                </div>
                <div className="text-[11px] text-ink-subtle truncate">
                  {settings.profile.role}
                </div>
              </div>
            )}
          </div>
          {!collapsed && <Settings className="h-3.5 w-3.5 text-ink-subtle shrink-0" />}
        </button>
      </div>
    </div>
  );
}

export function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { sidebarCollapsed, mobileNavOpen, setMobileNavOpen } = useUIStore();
  const { createBlankWorkspace } = useWorkspaceStore();
  const { renameConversation, deleteConversation } = useChatStore();
  const { settings } = useSettingsStore();

  const [newModalOpen, setNewModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const [renameChatTarget, setRenameChatTarget] = useState<Conversation | null>(null);
  const [renameChatDraft, setRenameChatDraft] = useState('');
  const [deleteChatTarget, setDeleteChatTarget] = useState<Conversation | null>(null);

  const handleCreateBlank = (e: React.FormEvent) => {
    e.preventDefault();
    const ws = createBlankWorkspace(
      newName.trim() || 'Untitled Workspace',
      newDesc.trim() || 'Custom adaptive workspace.'
    );
    setNewName('');
    setNewDesc('');
    setNewModalOpen(false);
    setMobileNavOpen(false);
    navigate(`/workspace/${ws.id}`);
  };

  const handleRenameChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameChatTarget) return;
    renameConversation(renameChatTarget.id, renameChatDraft);
    setRenameChatTarget(null);
  };

  const handleDeleteChat = (conv: Conversation) => {
    deleteConversation(conv.id);
    if (location.pathname === `/chat/${conv.id}`) {
      navigate('/');
    }
  };

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden lg:block fixed left-0 top-0 bottom-0 z-30 transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[260px]'
        }`}
      >
        <SidebarContent
          collapsed={sidebarCollapsed}
          onOpenNewWorkspaceModal={() => setNewModalOpen(true)}
          onRequestRenameChat={(conv) => {
            setRenameChatTarget(conv);
            setRenameChatDraft(conv.title);
          }}
          onRequestDeleteChat={(conv) => {
            if (settings.general.confirmBeforeDelete) {
              setDeleteChatTarget(conv);
            } else {
              handleDeleteChat(conv);
            }
          }}
        />
      </aside>

      {/* Mobile / Tablet Slide-over Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />
          <aside className="relative z-10 w-[272px] max-w-[84vw] h-full">
            <SidebarContent
              collapsed={false}
              onCloseMobile={() => setMobileNavOpen(false)}
              onOpenNewWorkspaceModal={() => setNewModalOpen(true)}
              onRequestRenameChat={(conv) => {
                setRenameChatTarget(conv);
                setRenameChatDraft(conv.title);
              }}
              onRequestDeleteChat={(conv) => {
                if (settings.general.confirmBeforeDelete) {
                  setDeleteChatTarget(conv);
                } else {
                  handleDeleteChat(conv);
                }
              }}
            />
          </aside>
        </div>
      )}

      {/* New Blank Workspace Modal */}
      <Modal
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        title="New Workspace"
        subtitle="Create a blank adaptive workspace or head home to generate one from a prompt."
      >
        <form onSubmit={handleCreateBlank} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink-muted mb-1.5">
              Workspace Name
            </label>
            <input
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., Q1 Architecture Sprint"
              className="w-full rounded-lg border border-line bg-surface-low px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-muted mb-1.5">
              Description
            </label>
            <input
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Brief focus or objective"
              className="w-full rounded-lg border border-line bg-surface-low px-3 py-2 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
            />
          </div>
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => {
                setNewModalOpen(false);
                setMobileNavOpen(false);
                navigate('/home');
              }}
              className="text-xs font-medium text-accent hover:underline"
            >
              Generate from AI prompt instead
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setNewModalOpen(false)}
                className="rounded-lg border border-line bg-surface-high px-3.5 py-2 text-xs font-medium text-ink hover:bg-surface-highest"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-accent-deep px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                Create
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Rename Chat Modal */}
      <Modal
        open={Boolean(renameChatTarget)}
        onClose={() => setRenameChatTarget(null)}
        title="Rename Conversation"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleRenameChatSubmit} className="space-y-4">
          <input
            autoFocus
            value={renameChatDraft}
            onChange={(e) => setRenameChatDraft(e.target.value)}
            placeholder="Conversation title..."
            className="w-full rounded-lg border border-line bg-surface-low px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRenameChatTarget(null)}
              className="rounded-lg border border-line bg-surface-high px-3.5 py-2 text-xs font-medium text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-accent-deep px-4 py-2 text-xs font-semibold text-white"
            >
              Save
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteChatTarget)}
        onClose={() => setDeleteChatTarget(null)}
        onConfirm={() => {
          if (deleteChatTarget) handleDeleteChat(deleteChatTarget);
        }}
        title="Delete Conversation"
        message={
          deleteChatTarget
            ? `Delete "${deleteChatTarget.title}" and all messages inside it?`
            : ''
        }
        confirmLabel="Delete"
        destructive
      />
    </>
  );
}
