import type { WidgetInstance, WidgetType, Workspace, WorkspaceCategory, WorkspaceType } from './workspace';

export type PromptMode = 'multimodal' | 'structured_plan' | 'research_synthesis' | 'open_canvas';

export interface WorkspacePlanInput {
  prompt: string;
  mode: PromptMode;
  attachedContext?: string;
}

export interface WorkspacePlan {
  name: string;
  description: string;
  type: WorkspaceType;
  category: WorkspaceCategory;
  previewKind: Workspace['previewKind'];
  widgets: Omit<WidgetInstance, 'id'>[];
  rationale: string;
}

export interface AssistantMutation {
  type:
    | 'add_task'
    | 'add_widget'
    | 'organize_phases'
    | 'toggle_layout'
    | 'update_plan'
    | 'none';
  summary: string;
  widgetToAdd?: Omit<WidgetInstance, 'id' | 'order'>;
  taskToAdd?: {
    title: string;
    description?: string;
    priority: 'low' | 'medium' | 'high';
  };
  targetLayout?: 'grid' | 'stack';
  targetSpans?: Record<string, 'full' | 'half' | 'third'>;
}

export interface AssistantResponse {
  reply: string;
  appliedAction?: string;
  mutation: AssistantMutation;
}

export interface AIServiceInterface {
  readonly providerLabel: string;
  readonly isSimulated: boolean;
  planWorkspaceFromPrompt(input: WorkspacePlanInput): Promise<WorkspacePlan>;
  processAssistantRequest(
    prompt: string,
    workspace: Workspace,
    verbosity?: 'concise' | 'detailed'
  ): Promise<AssistantResponse>;
}

export const WIDGET_LABELS: Record<WidgetType, string> = {
  task_board: 'Task Board',
  checklist: 'Checklist',
  notes: 'Notes',
  timeline: 'Timeline',
  calendar: 'Calendar',
  chart: 'Chart',
  table: 'Table',
  budget: 'Budget Tracker',
  research: 'Research Dossier',
  document: 'Document',
};
