import type { ComponentType } from 'react';
import {
  BarChart3,
  BookOpen,
  Calendar,
  CheckSquare,
  FileText,
  GitCommitHorizontal,
  Kanban,
  StickyNote,
  Table2,
  Wallet,
} from 'lucide-react';
import type {
  BudgetData,
  CalendarData,
  ChartData,
  ChecklistData,
  DocumentData,
  NotesData,
  ResearchData,
  TableData,
  TaskBoardData,
  TimelineData,
  WidgetData,
  WidgetDataMap,
  WidgetSpan,
  WidgetType,
  Workspace,
} from '../../types/workspace';
import { createId } from '../../utils/id';
import { TaskBoardWidget } from './TaskBoardWidget';
import { ChecklistWidget } from './ChecklistWidget';
import { NotesWidget } from './NotesWidget';
import { TimelineWidget } from './TimelineWidget';
import { CalendarWidget } from './CalendarWidget';
import { ChartWidget } from './ChartWidget';
import { TableWidget } from './TableWidget';
import { BudgetWidget } from './BudgetWidget';
import { ResearchWidget } from './ResearchWidget';
import { DocumentWidget } from './DocumentWidget';

export interface WidgetRegistryEntry<T extends WidgetType = WidgetType> {
  type: T;
  label: string;
  description: string;
  defaultSpan: WidgetSpan;
  icon: ComponentType<{ className?: string }>;
  createDefaultData: () => WidgetDataMap[T];
  Component: ComponentType<{
    data: WidgetDataMap[T];
    workspace?: Workspace;
    onChange: (next: WidgetDataMap[T]) => void;
  }>;
}

export const WIDGET_REGISTRY: { [K in WidgetType]: WidgetRegistryEntry<K> } = {
  task_board: {
    type: 'task_board',
    label: 'Task Board',
    description: 'Multi-column execution board with priorities and task movement.',
    defaultSpan: 'full',
    icon: Kanban,
    createDefaultData: (): TaskBoardData => {
      const c1 = createId('col');
      const c2 = createId('col');
      const c3 = createId('col');
      return {
        columns: [
          { id: c1, title: 'To Do' },
          { id: c2, title: 'In Progress' },
          { id: c3, title: 'Done' },
        ],
        tasks: [
          {
            id: createId('tsk'),
            columnId: c1,
            title: 'Define initial deliverable',
            priority: 'medium',
          },
        ],
      };
    },
    Component: TaskBoardWidget,
  },
  checklist: {
    type: 'checklist',
    label: 'Checklist',
    description: 'Track sequential actions with progress bar and completion ratio.',
    defaultSpan: 'half',
    icon: CheckSquare,
    createDefaultData: (): ChecklistData => ({
      items: [
        { id: createId('chk'), text: 'Outline primary objective', completed: false },
        { id: createId('chk'), text: 'Confirm review milestone', completed: false },
      ],
    }),
    Component: ChecklistWidget,
  },
  notes: {
    type: 'notes',
    label: 'Notes',
    description: 'Focused scratchpad with formatting shortcuts and local autosave.',
    defaultSpan: 'half',
    icon: StickyNote,
    createDefaultData: (): NotesData => ({
      content: '',
      lastSavedAt: new Date().toISOString(),
    }),
    Component: NotesWidget,
  },
  timeline: {
    type: 'timeline',
    label: 'Timeline',
    description: 'Phased milestones with target dates and completion sliders.',
    defaultSpan: 'half',
    icon: GitCommitHorizontal,
    createDefaultData: (): TimelineData => ({
      milestones: [
        {
          id: createId('ms'),
          title: 'Initial Checkpoint',
          date: '2026-12-10',
          phase: 'Phase 01',
          progress: 25,
          status: 'in_progress',
        },
      ],
    }),
    Component: TimelineWidget,
  },
  calendar: {
    type: 'calendar',
    label: 'Calendar',
    description: 'Monthly date grid with scheduled events and quick event entry.',
    defaultSpan: 'half',
    icon: Calendar,
    createDefaultData: (): CalendarData => ({
      month: 11,
      year: 2026,
      events: [],
    }),
    Component: CalendarWidget,
  },
  chart: {
    type: 'chart',
    label: 'Chart',
    description: 'Visual comparison bars synced to workspace data or custom series.',
    defaultSpan: 'half',
    icon: BarChart3,
    createDefaultData: (): ChartData => ({
      chartType: 'bar',
      subtitle: 'Custom metrics',
      unit: '%',
      sourceMode: 'custom',
      series: [
        { id: createId('pt'), label: 'Phase 1', value: 75 },
        { id: createId('pt'), label: 'Phase 2', value: 45 },
      ],
    }),
    Component: ChartWidget,
  },
  table: {
    type: 'table',
    label: 'Table',
    description: 'Editable structured spreadsheet grid with dynamic rows and columns.',
    defaultSpan: 'half',
    icon: Table2,
    createDefaultData: (): TableData => ({
      columns: ['Item', 'Owner', 'Status'],
      rows: [
        { id: createId('row'), cells: ['Core Specification', 'Team', 'Draft'] },
      ],
    }),
    Component: TableWidget,
  },
  budget: {
    type: 'budget',
    label: 'Budget Tracker',
    description: 'Line-item allocation tracker with totals and payment statuses.',
    defaultSpan: 'half',
    icon: Wallet,
    createDefaultData: (): BudgetData => ({
      currency: '$',
      totalBudget: 5000,
      entries: [
        {
          id: createId('bd'),
          item: 'Primary Allocation',
          category: 'Operations',
          amount: 1000,
          status: 'planned',
        },
      ],
    }),
    Component: BudgetWidget,
  },
  research: {
    type: 'research',
    label: 'Research Dossier',
    description: 'Structured synthesis sections, key takeaways, and verified sources.',
    defaultSpan: 'half',
    icon: BookOpen,
    createDefaultData: (): ResearchData => ({
      topicSummary: 'Outline your research scope and central hypotheses.',
      sections: [
        {
          id: createId('rs'),
          heading: 'Primary Observations',
          content: 'Synthesize findings here.',
          keyTakeaway: '',
        },
      ],
      sources: [],
    }),
    Component: ResearchWidget,
  },
  document: {
    type: 'document',
    label: 'Document',
    description: 'Block-based editorial document with headings, prose, and callouts.',
    defaultSpan: 'half',
    icon: FileText,
    createDefaultData: (): DocumentData => ({
      subtitle: 'Working Draft',
      blocks: [
        { id: createId('blk'), type: 'heading', content: 'Overview' },
        { id: createId('blk'), type: 'paragraph', content: 'Start writing structured documentation here.' },
      ],
    }),
    Component: DocumentWidget,
  },
};

export function createDefaultWidgetData(type: WidgetType): WidgetData {
  return WIDGET_REGISTRY[type].createDefaultData();
}

export const WIDGET_LIST = Object.values(WIDGET_REGISTRY);
