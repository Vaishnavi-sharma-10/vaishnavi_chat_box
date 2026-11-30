import { create } from 'zustand';
import type { AssistantMutation, WorkspacePlan } from '../types/ai';
import type {
  AssistantMessage,
  TaskBoardData,
  WidgetData,
  WidgetInstance,
  WidgetSpan,
  WidgetType,
  Workspace,
  WorkspaceTemplate,
} from '../types/workspace';
import { createInitialWorkspaces } from '../services/workspace/templates';
import { validateWorkspacePlan } from '../services/workspace/validator';
import { createId } from '../utils/id';
import { useSettingsStore } from './useSettingsStore';

const WORKSPACES_STORAGE_KEY = 'nexus_workspaces_v1';

function loadInitialWorkspaces(): Workspace[] {
  try {
    const raw = localStorage.getItem(WORKSPACES_STORAGE_KEY);
    if (!raw) {
      const seed = createInitialWorkspaces();
      localStorage.setItem(WORKSPACES_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as Workspace[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return createInitialWorkspaces();
  } catch {
    return createInitialWorkspaces();
  }
}

function persistWorkspaces(workspaces: Workspace[]) {
  const persistEnabled = useSettingsStore.getState().settings.privacy.persistLocally;
  if (!persistEnabled) return;
  try {
    localStorage.setItem(WORKSPACES_STORAGE_KEY, JSON.stringify(workspaces));
  } catch {
    // Ignore quota errors
  }
}

interface WorkspaceState {
  workspaces: Workspace[];
  createWorkspaceFromPlan: (plan: WorkspacePlan, prompt: string) => Workspace;
  createWorkspaceFromTemplate: (template: WorkspaceTemplate) => Workspace;
  createBlankWorkspace: (name: string, description?: string) => Workspace;
  renameWorkspace: (id: string, name: string, description?: string) => void;
  toggleArchiveWorkspace: (id: string) => void;
  deleteWorkspace: (id: string) => void;
  setWorkspaceLayoutMode: (id: string, mode: 'grid' | 'stack') => void;
  addWidget: (workspaceId: string, type: WidgetType, title: string, data: WidgetData, span?: WidgetSpan) => void;
  updateWidgetData: (workspaceId: string, widgetId: string, data: WidgetData) => void;
  updateWidgetTitle: (workspaceId: string, widgetId: string, title: string) => void;
  updateWidgetSpan: (workspaceId: string, widgetId: string, span: WidgetSpan) => void;
  moveWidget: (workspaceId: string, widgetId: string, direction: 'up' | 'down') => void;
  reorderWidgets: (workspaceId: string, activeId: string, overId: string) => void;
  removeWidget: (workspaceId: string, widgetId: string) => void;
  appendAssistantTurn: (
    workspaceId: string,
    userText: string,
    assistantText: string,
    mutation: AssistantMutation
  ) => void;
  resetToStarterWorkspaces: () => void;
  clearAllWorkspaces: () => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  workspaces: loadInitialWorkspaces(),

  createWorkspaceFromPlan: (plan, prompt) => {
    const validated = validateWorkspacePlan(plan);
    const now = new Date().toISOString();
    const newWorkspace: Workspace = {
      id: createId('ws'),
      name: plan.name,
      description: plan.description,
      type: plan.type,
      category: plan.category,
      previewKind: plan.previewKind,
      prompt,
      createdAt: now,
      updatedAt: now,
      layoutMode: 'grid',
      widgets: validated.valid ? validated.widgets : [],
      assistantHistory: [
        {
          id: createId('msg'),
          role: 'assistant',
          content: `Workspace created from your intention. ${plan.rationale}`,
          timestamp: now,
        },
      ],
    };

    const next = [newWorkspace, ...get().workspaces];
    persistWorkspaces(next);
    set({ workspaces: next });
    return newWorkspace;
  },

  createWorkspaceFromTemplate: (template) => {
    const now = new Date().toISOString();
    const base = template.buildWorkspace();
    const newWorkspace: Workspace = {
      ...base,
      id: createId('ws'),
      createdAt: now,
      updatedAt: now,
      assistantHistory: [
        {
          id: createId('msg'),
          role: 'assistant',
          content: `Initialized "${template.name}" workspace. You can edit any widget, add new modules, or ask me to adapt this layout.`,
          timestamp: now,
        },
      ],
    };
    const next = [newWorkspace, ...get().workspaces];
    persistWorkspaces(next);
    set({ workspaces: next });
    return newWorkspace;
  },

  createBlankWorkspace: (name, description = 'Custom adaptive workspace.') => {
    const now = new Date().toISOString();
    const newWorkspace: Workspace = {
      id: createId('ws'),
      name: name.trim() || 'Untitled Workspace',
      description: description.trim() || 'Custom adaptive workspace.',
      type: 'general',
      category: 'Productivity',
      previewKind: 'adaptive',
      createdAt: now,
      updatedAt: now,
      layoutMode: 'grid',
      widgets: [],
      assistantHistory: [],
    };
    const next = [newWorkspace, ...get().workspaces];
    persistWorkspaces(next);
    set({ workspaces: next });
    return newWorkspace;
  },

  renameWorkspace: (id, name, description) => {
    const next = get().workspaces.map((ws) =>
      ws.id === id
        ? {
            ...ws,
            name: name.trim() || ws.name,
            description: description !== undefined ? description.trim() : ws.description,
            updatedAt: new Date().toISOString(),
          }
        : ws
    );
    persistWorkspaces(next);
    set({ workspaces: next });
  },

  toggleArchiveWorkspace: (id) => {
    const next = get().workspaces.map((ws) =>
      ws.id === id
        ? { ...ws, archived: !ws.archived, updatedAt: new Date().toISOString() }
        : ws
    );
    persistWorkspaces(next);
    set({ workspaces: next });
  },

  deleteWorkspace: (id) => {
    const next = get().workspaces.filter((ws) => ws.id !== id);
    persistWorkspaces(next);
    set({ workspaces: next });
  },

  setWorkspaceLayoutMode: (id, layoutMode) => {
    const next = get().workspaces.map((ws) =>
      ws.id === id ? { ...ws, layoutMode, updatedAt: new Date().toISOString() } : ws
    );
    persistWorkspaces(next);
    set({ workspaces: next });
  },

  addWidget: (workspaceId, type, title, data, span = 'half') => {
    const next = get().workspaces.map((ws) => {
      if (ws.id !== workspaceId) return ws;
      const widget: WidgetInstance = {
        id: createId('wdg'),
        type,
        title,
        config: { span },
        data,
        order: ws.widgets.length,
      };
      return {
        ...ws,
        widgets: [...ws.widgets, widget],
        updatedAt: new Date().toISOString(),
      };
    });
    persistWorkspaces(next);
    set({ workspaces: next });
  },

  updateWidgetData: (workspaceId, widgetId, data) => {
    const next = get().workspaces.map((ws) => {
      if (ws.id !== workspaceId) return ws;
      return {
        ...ws,
        widgets: ws.widgets.map((w) => (w.id === widgetId ? { ...w, data } : w)),
        updatedAt: new Date().toISOString(),
      };
    });
    persistWorkspaces(next);
    set({ workspaces: next });
  },

  updateWidgetTitle: (workspaceId, widgetId, title) => {
    const next = get().workspaces.map((ws) => {
      if (ws.id !== workspaceId) return ws;
      return {
        ...ws,
        widgets: ws.widgets.map((w) =>
          w.id === widgetId ? { ...w, title: title.trim() || w.title } : w
        ),
        updatedAt: new Date().toISOString(),
      };
    });
    persistWorkspaces(next);
    set({ workspaces: next });
  },

  updateWidgetSpan: (workspaceId, widgetId, span) => {
    const next = get().workspaces.map((ws) => {
      if (ws.id !== workspaceId) return ws;
      return {
        ...ws,
        widgets: ws.widgets.map((w) =>
          w.id === widgetId ? { ...w, config: { ...w.config, span } } : w
        ),
        updatedAt: new Date().toISOString(),
      };
    });
    persistWorkspaces(next);
    set({ workspaces: next });
  },

  moveWidget: (workspaceId, widgetId, direction) => {
    const next = get().workspaces.map((ws) => {
      if (ws.id !== workspaceId) return ws;
      const idx = ws.widgets.findIndex((w) => w.id === widgetId);
      if (idx === -1) return ws;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= ws.widgets.length) return ws;
      const copy = [...ws.widgets];
      const [moved] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, moved);
      return {
        ...ws,
        widgets: copy.map((w, i) => ({ ...w, order: i })),
        updatedAt: new Date().toISOString(),
      };
    });
    persistWorkspaces(next);
    set({ workspaces: next });
  },

  reorderWidgets: (workspaceId, activeId, overId) => {
    if (activeId === overId) return;
    const next = get().workspaces.map((ws) => {
      if (ws.id !== workspaceId) return ws;
      const oldIndex = ws.widgets.findIndex((w) => w.id === activeId);
      const newIndex = ws.widgets.findIndex((w) => w.id === overId);
      if (oldIndex === -1 || newIndex === -1) return ws;
      const copy = [...ws.widgets];
      const [moved] = copy.splice(oldIndex, 1);
      copy.splice(newIndex, 0, moved);
      return {
        ...ws,
        widgets: copy.map((w, i) => ({ ...w, order: i })),
        updatedAt: new Date().toISOString(),
      };
    });
    persistWorkspaces(next);
    set({ workspaces: next });
  },

  removeWidget: (workspaceId, widgetId) => {
    const next = get().workspaces.map((ws) => {
      if (ws.id !== workspaceId) return ws;
      return {
        ...ws,
        widgets: ws.widgets.filter((w) => w.id !== widgetId).map((w, i) => ({ ...w, order: i })),
        updatedAt: new Date().toISOString(),
      };
    });
    persistWorkspaces(next);
    set({ workspaces: next });
  },

  appendAssistantTurn: (workspaceId, userText, assistantText, mutation) => {
    const now = new Date().toISOString();
    const userMsg: AssistantMessage = {
      id: createId('msg'),
      role: 'user',
      content: userText,
      timestamp: now,
    };
    const botMsg: AssistantMessage = {
      id: createId('msg'),
      role: 'assistant',
      content: assistantText,
      timestamp: now,
      appliedAction: mutation.type !== 'none' ? mutation.summary : undefined,
    };

    const next = get().workspaces.map((ws) => {
      if (ws.id !== workspaceId) return ws;
      let updatedWidgets = [...ws.widgets];
      let updatedLayout = ws.layoutMode;

      if (mutation.type === 'add_widget' && mutation.widgetToAdd) {
        const w: WidgetInstance = {
          ...mutation.widgetToAdd,
          id: createId('wdg'),
          order: updatedWidgets.length,
        };
        updatedWidgets.push(w);
      } else if (mutation.type === 'add_task' && mutation.taskToAdd) {
        const boardIdx = updatedWidgets.findIndex((w) => w.type === 'task_board');
        if (boardIdx !== -1) {
          const board = updatedWidgets[boardIdx];
          const data = board.data as TaskBoardData;
          const firstCol = data.columns[0]?.id || 'col_todo';
          updatedWidgets[boardIdx] = {
            ...board,
            data: {
              ...data,
              tasks: [
                ...data.tasks,
                {
                  id: createId('tsk'),
                  columnId: firstCol,
                  title: mutation.taskToAdd.title,
                  description: mutation.taskToAdd.description,
                  priority: mutation.taskToAdd.priority,
                },
              ],
            },
          };
        } else {
          updatedWidgets.push({
            id: createId('wdg'),
            type: 'task_board',
            title: 'Task Board',
            config: { span: 'full' },
            order: updatedWidgets.length,
            data: {
              columns: [
                { id: 'c_todo', title: 'To Do' },
                { id: 'c_prog', title: 'In Progress' },
                { id: 'c_done', title: 'Done' },
              ],
              tasks: [
                {
                  id: createId('tsk'),
                  columnId: 'c_todo',
                  title: mutation.taskToAdd.title,
                  description: mutation.taskToAdd.description,
                  priority: mutation.taskToAdd.priority,
                },
              ],
            },
          });
        }
      } else if (mutation.type === 'organize_phases') {
        const boardIdx = updatedWidgets.findIndex((w) => w.type === 'task_board');
        if (boardIdx !== -1) {
          const board = updatedWidgets[boardIdx];
          const data = board.data as TaskBoardData;
          const phaseLabels = ['Phase 1 · Discovery', 'Phase 2 · Execution', 'Phase 3 · Launch'];
          const updatedCols = data.columns.map((col, idx) => ({
            ...col,
            title: phaseLabels[idx] ?? `Phase ${idx + 1}`,
          }));
          updatedWidgets[boardIdx] = {
            ...board,
            data: { ...data, columns: updatedCols },
          };
        }
      } else if (mutation.type === 'toggle_layout' && mutation.targetLayout) {
        updatedLayout = mutation.targetLayout;
      }

      return {
        ...ws,
        layoutMode: updatedLayout,
        widgets: updatedWidgets,
        assistantHistory: [...ws.assistantHistory, userMsg, botMsg],
        updatedAt: now,
      };
    });

    persistWorkspaces(next);
    set({ workspaces: next });
  },

  resetToStarterWorkspaces: () => {
    const seed = createInitialWorkspaces();
    persistWorkspaces(seed);
    set({ workspaces: seed });
  },

  clearAllWorkspaces: () => {
    try {
      localStorage.removeItem(WORKSPACES_STORAGE_KEY);
    } catch {
      // Ignore
    }
    set({ workspaces: [] });
  },
}));
