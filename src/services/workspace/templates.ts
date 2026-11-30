import type { Workspace, WorkspaceTemplate } from '../../types/workspace';
import { createId } from '../../utils/id';

const nowMinus = (minutes: number) => new Date(Date.now() - minutes * 60000).toISOString();

export function createInitialWorkspaces(): Workspace[] {
  return [
    {
      id: 'ws_studio_launch',
      name: 'Studio Launch',
      description: 'Brand identity system, launch cadence, operational budget & go-to-market tasks.',
      type: 'startup',
      category: 'Business',
      previewKind: 'design',
      prompt: 'Plan my studio startup launch with tasks, milestones, budget, and notes.',
      createdAt: nowMinus(4320),
      updatedAt: nowMinus(4),
      layoutMode: 'grid',
      assistantHistory: [
        {
          id: createId('msg'),
          role: 'assistant',
          content:
            'Studio Launch workspace is initialized with your Launch Board, Release Timeline, Operational Budget, and Launch Brief notes. Ask me to add tasks, summarize progress, or adjust the layout.',
          timestamp: nowMinus(12),
        },
      ],
      widgets: [
        {
          id: 'wdg_sl_board',
          type: 'task_board',
          title: 'Launch Execution Board',
          config: { span: 'full' },
          order: 0,
          data: {
            columns: [
              { id: 'col_backlog', title: 'Backlog' },
              { id: 'col_progress', title: 'In Progress' },
              { id: 'col_done', title: 'Shipped' },
            ],
            tasks: [
              {
                id: 't_1',
                columnId: 'col_done',
                title: 'Finalize visual identity & typography scale',
                description: 'Lock Plus Jakarta Sans + JetBrains Mono token pairings.',
                priority: 'high',
                dueDate: 'Nov 24',
              },
              {
                id: 't_2',
                columnId: 'col_progress',
                title: 'Publish interactive product waitlist page',
                description: 'Include founding partner inquiry form and press kit link.',
                priority: 'high',
                dueDate: 'Dec 02',
              },
              {
                id: 't_3',
                columnId: 'col_progress',
                title: 'Record 90-second product walkthrough',
                description: 'Focus on adaptive canvas transitions and real workflows.',
                priority: 'medium',
                dueDate: 'Dec 05',
              },
              {
                id: 't_4',
                columnId: 'col_backlog',
                title: 'Send early access invitations to design cohort',
                description: 'Batch 1: 40 studios and independent product leads.',
                priority: 'medium',
                dueDate: 'Dec 09',
              },
            ],
          },
        },
        {
          id: 'wdg_sl_timeline',
          type: 'timeline',
          title: 'Release Milestones',
          config: { span: 'half' },
          order: 1,
          data: {
            milestones: [
              {
                id: 'm_1',
                title: 'Core Identity & Design System Freeze',
                date: '2026-11-24',
                phase: 'Phase 01 · Foundation',
                progress: 100,
                status: 'completed',
              },
              {
                id: 'm_2',
                title: 'Private Beta Cohort Onboarding',
                date: '2026-12-06',
                phase: 'Phase 02 · Validation',
                progress: 65,
                status: 'in_progress',
              },
              {
                id: 'm_3',
                title: 'Public Studio Launch & Press Release',
                date: '2026-12-18',
                phase: 'Phase 03 · Launch',
                progress: 20,
                status: 'planned',
              },
            ],
          },
        },
        {
          id: 'wdg_sl_budget',
          type: 'budget',
          title: 'Launch Capital Allocation',
          config: { span: 'half' },
          order: 2,
          data: {
            currency: '$',
            totalBudget: 18500,
            entries: [
              { id: 'b_1', item: 'Domain, infrastructure & hosting', category: 'Operations', amount: 2400, status: 'paid' },
              { id: 'b_2', item: 'Brand motion & film production', category: 'Media', amount: 4800, status: 'committed' },
              { id: 'b_3', item: 'Launch event & community salon', category: 'Community', amount: 3500, status: 'planned' },
              { id: 'b_4', item: 'Editorial press kit & print runs', category: 'Brand', amount: 1650, status: 'paid' },
            ],
          },
        },
        {
          id: 'wdg_sl_notes',
          type: 'notes',
          title: 'Founding Positioning Notes',
          config: { span: 'half' },
          order: 3,
          data: {
            lastSavedAt: nowMinus(4),
            content:
              'Core Thesis:\nBuild an intentional workspace that adapts to the shape of the problem rather than forcing teams into rigid templates.\n\nKey Narrative Pillars:\n1. Calm precision over noisy notifications.\n2. Every project begins with clear intent, then assembles only the tools needed.\n3. Designed for independent founders, researchers, and product teams.',
          },
        },
        {
          id: 'wdg_sl_checklist',
          type: 'checklist',
          title: 'Pre-Launch Readiness',
          config: { span: 'half' },
          order: 4,
          data: {
            items: [
              { id: 'c_1', text: 'Verify custom domain SSL and redirects', completed: true },
              { id: 'c_2', text: 'Prepare press kit photography & logos', completed: true },
              { id: 'c_3', text: 'Finalize onboarding email sequence', completed: false },
              { id: 'c_4', text: 'Confirm launch day support schedule', completed: false },
            ],
          },
        },
      ],
    },
    {
      id: 'ws_semester_intel',
      name: 'Semester Intelligence',
      description: 'Curriculum synthesis, cross-citation research dossier, exam schedule & study progress.',
      type: 'study',
      category: 'Education',
      previewKind: 'knowledge',
      prompt: 'Organize my semester courses, research readings, exam schedule, and study progress.',
      createdAt: nowMinus(10080),
      updatedAt: nowMinus(120),
      layoutMode: 'grid',
      assistantHistory: [],
      widgets: [
        {
          id: 'wdg_si_research',
          type: 'research',
          title: 'Seminar Synthesis & Readings',
          config: { span: 'half' },
          order: 0,
          data: {
            topicSummary:
              'Comparative study of Distributed Systems, Human-Computer Interaction, and Applied Linear Algebra for Fall Term.',
            sections: [
              {
                id: 'rs_1',
                heading: 'CS 410 · Consensus Protocols',
                content: 'Compare Raft leader election guarantees against Paxos multi-decree round trips under partition recovery.',
                keyTakeaway: 'Raft trades minor log constraints for significantly clearer invariants.',
              },
              {
                id: 'rs_2',
                heading: 'DES 302 · Spatial Interfaces',
                content: 'Review Engelbart and Kay direct manipulation principles in modern canvas software.',
                keyTakeaway: 'Low-latency feedback loops matter more than visual ornament.',
              },
            ],
            sources: [
              { id: 'src_1', title: 'In Search of an Understandable Consensus Algorithm', reference: 'Ongaro & Ousterhout (2014)', verified: true },
              { id: 'src_2', title: 'Augmenting Human Intellect', reference: 'Douglas Engelbart (1962)', verified: true },
            ],
          },
        },
        {
          id: 'wdg_si_calendar',
          type: 'calendar',
          title: 'Exam & Deliverable Calendar',
          config: { span: 'half' },
          order: 1,
          data: {
            month: 10,
            year: 2026,
            events: [
              { id: 'ev_1', title: 'CS 410 Raft Lab Demo', date: '2026-11-30', time: '14:00', category: 'Lab' },
              { id: 'ev_2', title: 'Linear Algebra Problem Set 6', date: '2026-12-04', time: '23:59', category: 'Deadline' },
              { id: 'ev_3', title: 'Spatial UI Critique Paper', date: '2026-12-10', time: '16:00', category: 'Seminar' },
            ],
          },
        },
        {
          id: 'wdg_si_chart',
          type: 'chart',
          title: 'Course Mastery Progress',
          config: { span: 'half' },
          order: 2,
          data: {
            chartType: 'bar',
            subtitle: 'Completion across active modules (%)',
            unit: '%',
            sourceMode: 'custom',
            series: [
              { id: 's_1', label: 'CS 410', value: 84, target: 100 },
              { id: 's_2', label: 'DES 302', value: 92, target: 100 },
              { id: 's_3', label: 'MATH 240', value: 68, target: 100 },
              { id: 's_4', label: 'PHIL 215', value: 75, target: 100 },
            ],
          },
        },
        {
          id: 'wdg_si_checklist',
          type: 'checklist',
          title: 'Weekly Study Focus',
          config: { span: 'half' },
          order: 3,
          data: {
            items: [
              { id: 'sc_1', text: 'Annotate Chapter 7 distributed snapshots paper', completed: true },
              { id: 'sc_2', text: 'Complete eigenvalue proof set', completed: false },
              { id: 'sc_3', text: 'Draft 1,200-word HCI spatial memory essay', completed: false },
            ],
          },
        },
      ],
    },
    {
      id: 'ws_portfolio_rebuild',
      name: 'Portfolio Rebuild',
      description: 'Case study architecture, interactive visual experiments, and release checklist.',
      type: 'creative',
      category: 'Creative',
      previewKind: 'prototype',
      prompt: 'Plan and manage my design portfolio rebuild.',
      createdAt: nowMinus(20160),
      updatedAt: nowMinus(1440),
      layoutMode: 'grid',
      assistantHistory: [],
      widgets: [
        {
          id: 'wdg_pr_doc',
          type: 'document',
          title: 'Editorial Architecture Brief',
          config: { span: 'half' },
          order: 0,
          data: {
            subtitle: '2026 Monograph & Selected Systems',
            blocks: [
              {
                id: 'db_1',
                type: 'heading',
                content: 'Design Direction',
              },
              {
                id: 'db_2',
                type: 'paragraph',
                content:
                  'Present four deep case studies with interactive before/after structural diagrams rather than static mockups. Keep navigation minimal and prioritize reading clarity.',
              },
              {
                id: 'db_3',
                type: 'callout',
                content: 'Target release window: Mid-December prior to winter design reviews.',
              },
            ],
          },
        },
        {
          id: 'wdg_pr_table',
          type: 'table',
          title: 'Case Study Production Matrix',
          config: { span: 'half' },
          order: 1,
          data: {
            columns: ['Case Study', 'Role', 'Status', 'Assets'],
            rows: [
              { id: 'r_1', cells: ['Adaptive Canvas OS', 'Lead Designer', 'Drafting', '8 / 10'] },
              { id: 'r_2', cells: ['Audio Instrument UI', 'Design Engineer', 'Ready', '12 / 12'] },
              { id: 'r_3', cells: ['Transit Wayfinding', 'Systems Design', 'In Review', '6 / 9'] },
            ],
          },
        },
        {
          id: 'wdg_pr_board',
          type: 'task_board',
          title: 'Build Sprint',
          config: { span: 'full' },
          order: 2,
          data: {
            columns: [
              { id: 'p_todo', title: 'Planned' },
              { id: 'p_doing', title: 'Building' },
              { id: 'p_done', title: 'Complete' },
            ],
            tasks: [
              {
                id: 'pt_1',
                columnId: 'p_done',
                title: 'Set up responsive grid & typography tokens',
                priority: 'high',
              },
              {
                id: 'pt_2',
                columnId: 'p_doing',
                title: 'Export high-DPI architectural diagrams',
                priority: 'medium',
              },
              {
                id: 'pt_3',
                columnId: 'p_todo',
                title: 'Optimize image preloading and Lighthouse score',
                priority: 'low',
              },
            ],
          },
        },
      ],
    },
    {
      id: 'ws_market_exploration',
      name: 'Market Exploration',
      description: 'Competitive quadrant benchmark, segment sizing table, and strategic synthesis.',
      type: 'research',
      category: 'Research',
      previewKind: 'strategy',
      prompt: 'Research market positioning and competitive landscape.',
      createdAt: nowMinus(30240),
      updatedAt: nowMinus(4320),
      layoutMode: 'grid',
      assistantHistory: [],
      widgets: [
        {
          id: 'wdg_me_chart',
          type: 'chart',
          title: 'Segment Adoption Benchmark',
          config: { span: 'half' },
          order: 0,
          data: {
            chartType: 'bar',
            subtitle: 'Estimated workflow adoption index by segment',
            unit: '%',
            sourceMode: 'custom',
            series: [
              { id: 'ms_1', label: 'Founders', value: 82 },
              { id: 'ms_2', label: 'Design Teams', value: 64 },
              { id: 'ms_3', label: 'Researchers', value: 58 },
              { id: 'ms_4', label: 'Consultants', value: 41 },
            ],
          },
        },
        {
          id: 'wdg_me_table',
          type: 'table',
          title: 'Competitive Landscape Matrix',
          config: { span: 'half' },
          order: 1,
          data: {
            columns: ['Platform', 'Core Focus', 'Adaptability', 'Pricing Tier'],
            rows: [
              { id: 'mr_1', cells: ['Static Docs Suite', 'Long-form notes', 'Low', '$12 / seat'] },
              { id: 'mr_2', cells: ['Issue Tracker Pro', 'Engineering sprints', 'Medium', '$16 / seat'] },
              { id: 'mr_3', cells: ['Canvas Board', 'Freeform diagrams', 'High', '$15 / seat'] },
            ],
          },
        },
        {
          id: 'wdg_me_research',
          type: 'research',
          title: 'Interview & Field Synthesis',
          config: { span: 'full' },
          order: 2,
          data: {
            topicSummary:
              'Findings from 18 qualitative interviews with product leads, independent analysts, and studio directors.',
            sections: [
              {
                id: 'mes_1',
                heading: 'Tool Fragmentation Tax',
                content:
                  'Teams routinely split a single initiative across 4 separate apps (tasks, docs, spreadsheets, calendars), losing context during handoffs.',
                keyTakeaway: 'Unified spatial workspaces eliminate manual cross-linking.',
              },
              {
                id: 'mes_2',
                heading: 'Template Fatigue',
                content:
                  'Users abandon rigid templates within two weeks if they cannot add or remove structural blocks as the project evolves.',
                keyTakeaway: 'Composable widget architecture drives sustained retention.',
              },
            ],
            sources: [
              { id: 'mesrc_1', title: 'Cohort Interview Transcripts (n=18)', reference: 'Internal Field Study · Oct 2026', verified: true },
              { id: 'mesrc_2', title: 'Workspace Tooling Survey', reference: 'Q3 Benchmark Report', verified: false },
            ],
          },
        },
      ],
    },
  ];
}

export const WORKSPACE_TEMPLATES: WorkspaceTemplate[] = [
  {
    id: 'tpl_startup_launch',
    name: 'Startup Launch',
    description: 'Coordinate product shipping, launch milestones, runway budget, and positioning notes in one command surface.',
    category: 'Business',
    type: 'startup',
    previewKind: 'design',
    highlights: ['Task Board', 'Timeline', 'Budget Tracker', 'Checklist'],
    buildWorkspace: () => ({
      name: 'Startup Launch',
      description: 'Go-to-market execution plan, milestones, budget allocation, and launch checklist.',
      type: 'startup',
      category: 'Business',
      previewKind: 'design',
      layoutMode: 'grid',
      assistantHistory: [],
      widgets: [
        {
          id: createId('wdg'),
          type: 'task_board',
          title: 'Launch Sprint Board',
          config: { span: 'full' },
          order: 0,
          data: {
            columns: [
              { id: 'col_1', title: 'To Do' },
              { id: 'col_2', title: 'In Progress' },
              { id: 'col_3', title: 'Ready' },
            ],
            tasks: [
              { id: createId('tsk'), columnId: 'col_3', title: 'Define core value proposition', priority: 'high', dueDate: 'Week 1' },
              { id: createId('tsk'), columnId: 'col_2', title: 'Build landing page & waitlist capture', priority: 'high', dueDate: 'Week 2' },
              { id: createId('tsk'), columnId: 'col_1', title: 'Line up 10 design partner interviews', priority: 'medium', dueDate: 'Week 3' },
            ],
          },
        },
        {
          id: createId('wdg'),
          type: 'timeline',
          title: 'Launch Roadmap',
          config: { span: 'half' },
          order: 1,
          data: {
            milestones: [
              { id: createId('ms'), title: 'MVP Feature Freeze', date: '2026-12-05', phase: 'Build', progress: 80, status: 'in_progress' },
              { id: createId('ms'), title: 'Private Beta Release', date: '2026-12-15', phase: 'Beta', progress: 30, status: 'planned' },
              { id: createId('ms'), title: 'Public Launch Day', date: '2027-01-08', phase: 'Launch', progress: 0, status: 'planned' },
            ],
          },
        },
        {
          id: createId('wdg'),
          type: 'budget',
          title: 'Launch Budget',
          config: { span: 'half' },
          order: 2,
          data: {
            currency: '$',
            totalBudget: 12000,
            entries: [
              { id: createId('bd'), item: 'Cloud infrastructure & domains', category: 'Infra', amount: 1200, status: 'paid' },
              { id: createId('bd'), item: 'Product demo video', category: 'Marketing', amount: 2800, status: 'committed' },
              { id: createId('bd'), item: 'Paid acquisition test', category: 'Growth', amount: 2500, status: 'planned' },
            ],
          },
        },
      ],
    }),
  },
  {
    id: 'tpl_exam_prep',
    name: 'Exam Preparation',
    description: 'Structure syllabus topics, timed practice checklists, study calendar, and mastery progress.',
    category: 'Education',
    type: 'study',
    previewKind: 'knowledge',
    highlights: ['Checklist', 'Calendar', 'Progress Chart', 'Notes'],
    buildWorkspace: () => ({
      name: 'Exam Preparation',
      description: 'Focused study plan with topic checklists, exam dates, and mastery tracking.',
      type: 'study',
      category: 'Education',
      previewKind: 'knowledge',
      layoutMode: 'grid',
      assistantHistory: [],
      widgets: [
        {
          id: createId('wdg'),
          type: 'checklist',
          title: 'Syllabus Coverage',
          config: { span: 'half' },
          order: 0,
          data: {
            items: [
              { id: createId('chk'), text: 'Core foundations & definitions review', completed: true },
              { id: createId('chk'), text: 'Complete timed practice exam #1', completed: false },
              { id: createId('chk'), text: 'Synthesize weak-spot formula sheet', completed: false },
              { id: createId('chk'), text: 'Final mock walkthrough under exam timing', completed: false },
            ],
          },
        },
        {
          id: createId('wdg'),
          type: 'calendar',
          title: 'Study & Exam Schedule',
          config: { span: 'half' },
          order: 1,
          data: {
            month: 11,
            year: 2026,
            events: [
              { id: createId('ev'), title: 'Mock Exam Session', date: '2026-12-06', time: '09:00', category: 'Practice' },
              { id: createId('ev'), title: 'Final Examination', date: '2026-12-16', time: '10:00', category: 'Exam' },
            ],
          },
        },
        {
          id: createId('wdg'),
          type: 'chart',
          title: 'Topic Confidence (%)',
          config: { span: 'half' },
          order: 2,
          data: {
            chartType: 'bar',
            subtitle: 'Self-assessed readiness by module',
            unit: '%',
            series: [
              { id: createId('pt'), label: 'Module 1', value: 88 },
              { id: createId('pt'), label: 'Module 2', value: 72 },
              { id: createId('pt'), label: 'Module 3', value: 54 },
              { id: createId('pt'), label: 'Module 4', value: 65 },
            ],
          },
        },
        {
          id: createId('wdg'),
          type: 'notes',
          title: 'Key Concepts & Recall Notes',
          config: { span: 'half' },
          order: 3,
          data: {
            lastSavedAt: new Date().toISOString(),
            content: 'Active Recall Prompts:\n- Explain core assumptions behind Theorem 3 without notes.\n- Practice 5 edge-case derivations before Friday.',
          },
        },
      ],
    }),
  },
  {
    id: 'tpl_content_planner',
    name: 'Content Planner',
    description: 'Editorial pipeline for essays, video dispatches, publishing dates, and channel performance.',
    category: 'Creative',
    type: 'creative',
    previewKind: 'prototype',
    highlights: ['Task Board', 'Calendar', 'Table', 'Document'],
    buildWorkspace: () => ({
      name: 'Content Planner',
      description: 'Multi-channel editorial calendar, production pipeline, and draft briefs.',
      type: 'creative',
      category: 'Creative',
      previewKind: 'prototype',
      layoutMode: 'grid',
      assistantHistory: [],
      widgets: [
        {
          id: createId('wdg'),
          type: 'task_board',
          title: 'Editorial Pipeline',
          config: { span: 'full' },
          order: 0,
          data: {
            columns: [
              { id: 'c_idea', title: 'Pitch & Outline' },
              { id: 'c_draft', title: 'Drafting' },
              { id: 'c_pub', title: 'Published' },
            ],
            tasks: [
              { id: createId('tsk'), columnId: 'c_draft', title: 'Essay: Spatial Software Architecture', priority: 'high', dueDate: 'Dec 04' },
              { id: createId('tsk'), columnId: 'c_idea', title: 'Video walkthrough: Modular Workflows', priority: 'medium', dueDate: 'Dec 11' },
            ],
          },
        },
        {
          id: createId('wdg'),
          type: 'table',
          title: 'Distribution Schedule',
          config: { span: 'half' },
          order: 1,
          data: {
            columns: ['Piece', 'Channel', 'Publish Date', 'Owner'],
            rows: [
              { id: createId('row'), cells: ['Spatial Software Essay', 'Journal', '2026-12-05', 'Editorial'] },
              { id: createId('row'), cells: ['Modular Workflows Demo', 'Video', '2026-12-12', 'Studio'] },
            ],
          },
        },
        {
          id: createId('wdg'),
          type: 'document',
          title: 'Editorial Style Brief',
          config: { span: 'half' },
          order: 2,
          data: {
            subtitle: 'Voice & Formatting Standards',
            blocks: [
              { id: createId('blk'), type: 'heading', content: 'Tone Principles' },
              { id: createId('blk'), type: 'paragraph', content: 'Write clearly and concretely. Favor real system walkthroughs over abstract hype.' },
            ],
          },
        },
      ],
    }),
  },
  {
    id: 'tpl_personal_finance',
    name: 'Personal Finance',
    description: 'Track monthly allocations, savings targets, recurring obligations, and spending breakdown.',
    category: 'Personal',
    type: 'finance',
    previewKind: 'strategy',
    highlights: ['Budget Tracker', 'Chart', 'Table', 'Checklist'],
    buildWorkspace: () => ({
      name: 'Personal Finance',
      description: 'Monthly cashflow ledger, savings goals, and category allocations.',
      type: 'finance',
      category: 'Personal',
      previewKind: 'strategy',
      layoutMode: 'grid',
      assistantHistory: [],
      widgets: [
        {
          id: createId('wdg'),
          type: 'budget',
          title: 'Monthly Cashflow & Budget',
          config: { span: 'half' },
          order: 0,
          data: {
            currency: '$',
            totalBudget: 5200,
            entries: [
              { id: createId('bd'), item: 'Housing & Utilities', category: 'Fixed', amount: 2150, status: 'paid' },
              { id: createId('bd'), item: 'Index Fund Transfer', category: 'Savings', amount: 1100, status: 'committed' },
              { id: createId('bd'), item: 'Groceries & Dining', category: 'Living', amount: 680, status: 'planned' },
            ],
          },
        },
        {
          id: createId('wdg'),
          type: 'chart',
          title: 'Allocation Breakdown',
          config: { span: 'half' },
          order: 1,
          data: {
            chartType: 'bar',
            subtitle: 'Monthly spend by category ($)',
            unit: '$',
            series: [
              { id: createId('pt'), label: 'Fixed', value: 2150 },
              { id: createId('pt'), label: 'Savings', value: 1100 },
              { id: createId('pt'), label: 'Living', value: 680 },
              { id: createId('pt'), label: 'Travel', value: 350 },
            ],
          },
        },
        {
          id: createId('wdg'),
          type: 'checklist',
          title: 'Monthly Close Checklist',
          config: { span: 'full' },
          order: 2,
          data: {
            items: [
              { id: createId('chk'), text: 'Verify automated savings transfer settled', completed: true },
              { id: createId('chk'), text: 'Audit recurring software subscriptions', completed: false },
            ],
          },
        },
      ],
    }),
  },
  {
    id: 'tpl_travel_planner',
    name: 'Travel Planner',
    description: 'Day-by-day itinerary, trip calendar, lodging & transit budget, and packing checklist.',
    category: 'Planning',
    type: 'travel',
    previewKind: 'adaptive',
    highlights: ['Timeline', 'Calendar', 'Budget Tracker', 'Table'],
    buildWorkspace: () => ({
      name: 'Travel Planner',
      description: 'Structured trip itinerary, reservations ledger, and packing checklist.',
      type: 'travel',
      category: 'Planning',
      previewKind: 'adaptive',
      layoutMode: 'grid',
      assistantHistory: [],
      widgets: [
        {
          id: createId('wdg'),
          type: 'timeline',
          title: 'Trip Itinerary Phases',
          config: { span: 'half' },
          order: 0,
          data: {
            milestones: [
              { id: createId('ms'), title: 'Arrival & Hotel Check-in', date: '2026-12-12', phase: 'Day 01', progress: 100, status: 'completed' },
              { id: createId('ms'), title: 'Architecture & Museum Route', date: '2026-12-13', phase: 'Day 02', progress: 50, status: 'in_progress' },
              { id: createId('ms'), title: 'Coastal Rail Excursion', date: '2026-12-15', phase: 'Day 04', progress: 0, status: 'planned' },
            ],
          },
        },
        {
          id: createId('wdg'),
          type: 'budget',
          title: 'Trip Budget',
          config: { span: 'half' },
          order: 1,
          data: {
            currency: '$',
            totalBudget: 3600,
            entries: [
              { id: createId('bd'), item: 'Roundtrip Airfare', category: 'Transit', amount: 1180, status: 'paid' },
              { id: createId('bd'), item: 'Boutique Hotel (5 nights)', category: 'Lodging', amount: 1250, status: 'committed' },
              { id: createId('bd'), item: 'Dining & Rail Passes', category: 'Daily', amount: 640, status: 'planned' },
            ],
          },
        },
        {
          id: createId('wdg'),
          type: 'table',
          title: 'Places & Reservations',
          config: { span: 'half' },
          order: 2,
          data: {
            columns: ['Place', 'District', 'Booking', 'Notes'],
            rows: [
              { id: createId('row'), cells: ['Design Museum', 'Central', 'Confirmed 10:30', 'Morning entry'] },
              { id: createId('row'), cells: ['Roastery & Bakery', 'East', 'Walk-in', 'Great espresso'] },
            ],
          },
        },
        {
          id: createId('wdg'),
          type: 'checklist',
          title: 'Packing & Documents',
          config: { span: 'half' },
          order: 3,
          data: {
            items: [
              { id: createId('chk'), text: 'Passport & digital boarding passes', completed: true },
              { id: createId('chk'), text: 'Universal power adapter & battery pack', completed: false },
              { id: createId('chk'), text: 'Offline transit map downloaded', completed: false },
            ],
          },
        },
      ],
    }),
  },
  {
    id: 'tpl_research_project',
    name: 'Research Project',
    description: 'Synthesize primary sources, structured literature notes, methodology table, and long-form paper.',
    category: 'Research',
    type: 'research',
    previewKind: 'knowledge',
    highlights: ['Research Dossier', 'Document', 'Table', 'Notes'],
    buildWorkspace: () => ({
      name: 'Research Project',
      description: 'Structured synthesis dossier, source verification table, and manuscript draft.',
      type: 'research',
      category: 'Research',
      previewKind: 'knowledge',
      layoutMode: 'grid',
      assistantHistory: [],
      widgets: [
        {
          id: createId('wdg'),
          type: 'research',
          title: 'Literature & Evidence Dossier',
          config: { span: 'half' },
          order: 0,
          data: {
            topicSummary: 'Investigating primary mechanisms, empirical benchmarks, and open methodological gaps.',
            sections: [
              {
                id: createId('rs'),
                heading: 'Hypothesis & Scope',
                content: 'Evaluate measurable performance shifts across controlled baseline trials.',
                keyTakeaway: 'Clear control group separation reduces variance.',
              },
            ],
            sources: [
              { id: createId('src'), title: 'Foundational Survey Paper', reference: 'Journal Archive · 2025', verified: true },
            ],
          },
        },
        {
          id: createId('wdg'),
          type: 'document',
          title: 'Working Paper Draft',
          config: { span: 'half' },
          order: 1,
          data: {
            subtitle: 'Draft v0.2',
            blocks: [
              { id: createId('blk'), type: 'heading', content: 'Abstract' },
              { id: createId('blk'), type: 'paragraph', content: 'This paper examines structured evidence across primary experimental runs and synthesizes actionable conclusions.' },
            ],
          },
        },
        {
          id: createId('wdg'),
          type: 'table',
          title: 'Source Verification Log',
          config: { span: 'full' },
          order: 2,
          data: {
            columns: ['Source', 'Year', 'Methodology', 'Relevance'],
            rows: [
              { id: createId('row'), cells: ['Primary Dataset A', '2025', 'Longitudinal', 'High'] },
              { id: createId('row'), cells: ['Field Benchmark B', '2026', 'Comparative', 'Medium'] },
            ],
          },
        },
      ],
    }),
  },
  {
    id: 'tpl_portfolio_builder',
    name: 'Portfolio Builder',
    description: 'Curate case studies, design artifacts, narrative positioning, and deployment checklist.',
    category: 'Creative',
    type: 'creative',
    previewKind: 'prototype',
    highlights: ['Document', 'Task Board', 'Table', 'Checklist'],
    buildWorkspace: () => ({
      name: 'Portfolio Builder',
      description: 'Case study curation, copy editing, and launch readiness checklist.',
      type: 'creative',
      category: 'Creative',
      previewKind: 'prototype',
      layoutMode: 'grid',
      assistantHistory: [],
      widgets: [
        {
          id: createId('wdg'),
          type: 'document',
          title: 'About & Positioning Statement',
          config: { span: 'half' },
          order: 0,
          data: {
            subtitle: 'Hero Introduction',
            blocks: [
              { id: createId('blk'), type: 'heading', content: 'Practice Focus' },
              { id: createId('blk'), type: 'paragraph', content: 'Independent product designer & front-end architect crafting calm, high-density creative software.' },
            ],
          },
        },
        {
          id: createId('wdg'),
          type: 'checklist',
          title: 'Site Launch Checklist',
          config: { span: 'half' },
          order: 1,
          data: {
            items: [
              { id: createId('chk'), text: 'Write 3 deep case studies with outcome metrics', completed: false },
              { id: createId('chk'), text: 'Verify mobile & tablet responsive typography', completed: false },
              { id: createId('chk'), text: 'Configure custom domain and OpenGraph previews', completed: false },
            ],
          },
        },
      ],
    }),
  },
  {
    id: 'tpl_project_management',
    name: 'Project Management',
    description: 'End-to-end delivery workspace with Kanban board, milestone timeline, and sprint notes.',
    category: 'Productivity',
    type: 'project',
    previewKind: 'design',
    highlights: ['Task Board', 'Timeline', 'Chart', 'Notes'],
    buildWorkspace: () => ({
      name: 'Project Management',
      description: 'Cross-functional delivery tracker with task board, milestones, and velocity chart.',
      type: 'project',
      category: 'Productivity',
      previewKind: 'design',
      layoutMode: 'grid',
      assistantHistory: [],
      widgets: [
        {
          id: createId('wdg'),
          type: 'task_board',
          title: 'Sprint Board',
          config: { span: 'full' },
          order: 0,
          data: {
            columns: [
              { id: 'pm_todo', title: 'Backlog' },
              { id: 'pm_prog', title: 'In Progress' },
              { id: 'pm_rev', title: 'Review' },
              { id: 'pm_done', title: 'Done' },
            ],
            tasks: [
              { id: createId('tsk'), columnId: 'pm_done', title: 'Kickoff alignment & scope sign-off', priority: 'high' },
              { id: createId('tsk'), columnId: 'pm_prog', title: 'Implement core API integration', priority: 'high' },
              { id: createId('tsk'), columnId: 'pm_rev', title: 'QA edge-case verification', priority: 'medium' },
              { id: createId('tsk'), columnId: 'pm_todo', title: 'Prepare release documentation', priority: 'low' },
            ],
          },
        },
        {
          id: createId('wdg'),
          type: 'timeline',
          title: 'Delivery Phases',
          config: { span: 'half' },
          order: 1,
          data: {
            milestones: [
              { id: createId('ms'), title: 'Architecture Sign-Off', date: '2026-12-02', phase: 'Phase 1', progress: 100, status: 'completed' },
              { id: createId('ms'), title: 'Feature Complete', date: '2026-12-14', phase: 'Phase 2', progress: 45, status: 'in_progress' },
            ],
          },
        },
        {
          id: createId('wdg'),
          type: 'notes',
          title: 'Decision Log',
          config: { span: 'half' },
          order: 2,
          data: {
            lastSavedAt: new Date().toISOString(),
            content: 'Key Decisions:\n- Keep sprint cadence to 2-week blocks.\n- Weekly async status summary every Friday.',
          },
        },
      ],
    }),
  },
  {
    id: 'tpl_habit_tracker',
    name: 'Habit Tracker',
    description: 'Daily routine checklist, weekly consistency chart, and personal reflection notes.',
    category: 'Personal',
    type: 'general',
    previewKind: 'strategy',
    highlights: ['Checklist', 'Chart', 'Notes'],
    buildWorkspace: () => ({
      name: 'Habit Tracker',
      description: 'Daily rituals, consistency metrics, and weekly reflection log.',
      type: 'general',
      category: 'Personal',
      previewKind: 'strategy',
      layoutMode: 'grid',
      assistantHistory: [],
      widgets: [
        {
          id: createId('wdg'),
          type: 'checklist',
          title: 'Daily Non-Negotiables',
          config: { span: 'half' },
          order: 0,
          data: {
            items: [
              { id: createId('chk'), text: '90 minutes deep focus before checking messages', completed: true },
              { id: createId('chk'), text: '30 minutes outdoor movement', completed: false },
              { id: createId('chk'), text: 'Read 20 pages of non-fiction', completed: false },
            ],
          },
        },
        {
          id: createId('wdg'),
          type: 'chart',
          title: 'Weekly Consistency',
          config: { span: 'half' },
          order: 1,
          data: {
            chartType: 'bar',
            subtitle: 'Routine completion rate (%)',
            unit: '%',
            series: [
              { id: createId('pt'), label: 'Mon', value: 100 },
              { id: createId('pt'), label: 'Tue', value: 85 },
              { id: createId('pt'), label: 'Wed', value: 90 },
              { id: createId('pt'), label: 'Thu', value: 75 },
              { id: createId('pt'), label: 'Fri', value: 95 },
            ],
          },
        },
      ],
    }),
  },
  {
    id: 'tpl_freelance_mgmt',
    name: 'Freelance Management',
    description: 'Manage active client engagements, invoice ledger, project calendar, and scope notes.',
    category: 'Business',
    type: 'startup',
    previewKind: 'design',
    highlights: ['Table', 'Budget Tracker', 'Task Board', 'Calendar'],
    buildWorkspace: () => ({
      name: 'Freelance Management',
      description: 'Client pipeline, retainer ledger, deliverables board, and calendar.',
      type: 'startup',
      category: 'Business',
      previewKind: 'design',
      layoutMode: 'grid',
      assistantHistory: [],
      widgets: [
        {
          id: createId('wdg'),
          type: 'table',
          title: 'Active Client Roster',
          config: { span: 'half' },
          order: 0,
          data: {
            columns: ['Client', 'Engagement', 'Retainer', 'Status'],
            rows: [
              { id: createId('row'), cells: ['Northstar Labs', 'Design System', '$4,500', 'Active'] },
              { id: createId('row'), cells: ['Vesper Audio', 'Product UI', '$3,800', 'Final Review'] },
            ],
          },
        },
        {
          id: createId('wdg'),
          type: 'budget',
          title: 'Quarterly Revenue & Expenses',
          config: { span: 'half' },
          order: 1,
          data: {
            currency: '$',
            totalBudget: 15000,
            entries: [
              { id: createId('bd'), item: 'Software & Design Tools', category: 'Overhead', amount: 340, status: 'paid' },
              { id: createId('bd'), item: 'Tax Reserve Allocation', category: 'Reserve', amount: 3200, status: 'committed' },
            ],
          },
        },
        {
          id: createId('wdg'),
          type: 'task_board',
          title: 'Client Deliverables',
          config: { span: 'full' },
          order: 2,
          data: {
            columns: [
              { id: 'fr_1', title: 'Next Up' },
              { id: 'fr_2', title: 'In Progress' },
              { id: 'fr_3', title: 'Invoiced' },
            ],
            tasks: [
              { id: createId('tsk'), columnId: 'fr_2', title: 'Deliver Figma component specs for Northstar', priority: 'high', dueDate: 'Dec 03' },
              { id: createId('tsk'), columnId: 'fr_1', title: 'Send December retainer invoice', priority: 'medium', dueDate: 'Dec 01' },
            ],
          },
        },
      ],
    }),
  },
];
