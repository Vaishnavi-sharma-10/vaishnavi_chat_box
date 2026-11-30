export type WorkspaceType =
  | 'startup'
  | 'study'
  | 'travel'
  | 'research'
  | 'project'
  | 'creative'
  | 'finance'
  | 'general';

export type WorkspaceCategory =
  | 'Productivity'
  | 'Education'
  | 'Business'
  | 'Personal'
  | 'Research'
  | 'Creative'
  | 'Planning';

export type WidgetType =
  | 'task_board'
  | 'checklist'
  | 'notes'
  | 'timeline'
  | 'calendar'
  | 'chart'
  | 'table'
  | 'budget'
  | 'research'
  | 'document';

export type WidgetSpan = 'full' | 'half' | 'third';

export type TaskPriority = 'low' | 'medium' | 'high';

export interface TaskColumn {
  id: string;
  title: string;
}

export interface TaskItem {
  id: string;
  columnId: string;
  title: string;
  description?: string;
  priority: TaskPriority;
  dueDate?: string;
}

export interface TaskBoardData {
  columns: TaskColumn[];
  tasks: TaskItem[];
}

export interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface ChecklistData {
  items: ChecklistItem[];
}

export interface NotesData {
  content: string;
  lastSavedAt: string;
}

export interface TimelineMilestone {
  id: string;
  title: string;
  date: string;
  phase: string;
  progress: number; // 0-100
  status: 'planned' | 'in_progress' | 'completed';
}

export interface TimelineData {
  milestones: TimelineMilestone[];
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string;
  category?: string;
}

export interface CalendarData {
  month: number; // 0-11
  year: number;
  events: CalendarEvent[];
}

export interface ChartSeriesPoint {
  id: string;
  label: string;
  value: number;
  target?: number;
}

export interface ChartData {
  chartType: 'bar' | 'progress';
  subtitle?: string;
  unit?: string;
  sourceMode?: 'custom' | 'workspace_tasks' | 'workspace_budget';
  series: ChartSeriesPoint[];
}

export interface TableRow {
  id: string;
  cells: string[];
}

export interface TableData {
  columns: string[];
  rows: TableRow[];
}

export interface BudgetEntry {
  id: string;
  item: string;
  category: string;
  amount: number;
  status: 'planned' | 'committed' | 'paid';
}

export interface BudgetData {
  currency: string;
  totalBudget: number;
  entries: BudgetEntry[];
}

export interface ResearchSection {
  id: string;
  heading: string;
  content: string;
  keyTakeaway?: string;
}

export interface ResearchSource {
  id: string;
  title: string;
  reference: string;
  verified: boolean;
}

export interface ResearchData {
  topicSummary: string;
  sections: ResearchSection[];
  sources: ResearchSource[];
}

export interface DocumentBlock {
  id: string;
  type: 'heading' | 'paragraph' | 'callout';
  content: string;
}

export interface DocumentData {
  subtitle?: string;
  blocks: DocumentBlock[];
}

export type WidgetDataMap = {
  task_board: TaskBoardData;
  checklist: ChecklistData;
  notes: NotesData;
  timeline: TimelineData;
  calendar: CalendarData;
  chart: ChartData;
  table: TableData;
  budget: BudgetData;
  research: ResearchData;
  document: DocumentData;
};

export type WidgetData = WidgetDataMap[WidgetType];

export interface WidgetInstance<T extends WidgetType = WidgetType> {
  id: string;
  type: T;
  title: string;
  config: {
    span: WidgetSpan;
  };
  data: WidgetDataMap[T];
  order: number;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  appliedAction?: string;
}

export interface Workspace {
  id: string;
  name: string;
  description: string;
  type: WorkspaceType;
  category: WorkspaceCategory;
  previewKind: 'design' | 'knowledge' | 'prototype' | 'strategy' | 'adaptive';
  prompt?: string;
  createdAt: string;
  updatedAt: string;
  archived?: boolean;
  layoutMode: 'grid' | 'stack';
  widgets: WidgetInstance[];
  assistantHistory: AssistantMessage[];
}

export interface WorkspaceTemplate {
  id: string;
  name: string;
  description: string;
  category: WorkspaceCategory;
  type: WorkspaceType;
  previewKind: Workspace['previewKind'];
  highlights: string[];
  buildWorkspace: () => Omit<Workspace, 'id' | 'createdAt' | 'updatedAt'>;
}
