import type { PromptMode, WorkspacePlan, WorkspacePlanInput } from '../../types/ai';
import { createId } from '../../utils/id';

function extractWorkspaceTitle(prompt: string): string {
  const cleaned = prompt
    .replace(/^(plan|build|create|organize|research|design|manage|prepare|make)\s+(a|an|my|the)?\s*/i, '')
    .replace(/[.!?]+$/, '')
    .trim();

  if (!cleaned) return 'Adaptive Workspace';

  const words = cleaned.split(/\s+/).slice(0, 5);
  return words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function detectCategoryIntent(prompt: string, mode: PromptMode) {
  const p = prompt.toLowerCase();

  if (/\b(japan|trip|travel|itinerary|flight|hotel|vacation|tour)\b/.test(p)) {
    return 'travel' as const;
  }
  if (/\b(startup|launch|saas|founder|company|go-to-market|marketing|freelance|business)\b/.test(p)) {
    return 'startup' as const;
  }
  if (/\b(semester|study|exam|course|syllabus|homework|university|college|learn|curriculum)\b/.test(p)) {
    return 'study' as const;
  }
  if (/\b(research|technology|paper|thesis|literature|synthesis|benchmark|study of|explore)\b/.test(p) || mode === 'research_synthesis') {
    return 'research' as const;
  }
  if (/\b(finance|budget|expense|saving|cashflow|invest)\b/.test(p)) {
    return 'finance' as const;
  }
  if (/\b(portfolio|design|brand|content|editorial|video|writing)\b/.test(p)) {
    return 'creative' as const;
  }
  if (/\b(project|roadmap|sprint|build|app|prototype|product)\b/.test(p) || mode === 'structured_plan') {
    return 'project' as const;
  }
  return 'general' as const;
}

export function generateLocalWorkspacePlan(input: WorkspacePlanInput): WorkspacePlan {
  const { prompt, mode, attachedContext } = input;
  const intent = detectCategoryIntent(prompt, mode);
  const derivedTitle = extractWorkspaceTitle(prompt);
  const contextNote = attachedContext?.trim()
    ? `\n\nAttached Context:\n${attachedContext.trim()}`
    : '';

  if (intent === 'startup') {
    return {
      name: derivedTitle || 'Startup Launch',
      description: `Adaptive execution workspace generated for: "${prompt.trim()}"`,
      type: 'startup',
      category: 'Business',
      previewKind: 'design',
      rationale: 'Selected Task Board, Milestones Timeline, Capital Budget, Research Dossier, and Strategy Notes for venture execution.',
      widgets: [
        {
          type: 'task_board',
          title: 'Launch Execution Board',
          config: { span: 'full' },
          order: 0,
          data: {
            columns: [
              { id: 'c_backlog', title: 'Backlog' },
              { id: 'c_active', title: 'In Progress' },
              { id: 'c_done', title: 'Ready' },
            ],
            tasks: [
              { id: createId('t'), columnId: 'c_done', title: 'Define core positioning & target audience', priority: 'high', dueDate: 'Week 1' },
              { id: createId('t'), columnId: 'c_active', title: 'Build landing page & early access funnel', priority: 'high', dueDate: 'Week 2' },
              { id: createId('t'), columnId: 'c_active', title: 'Prepare product demo & launch assets', priority: 'medium', dueDate: 'Week 3' },
              { id: createId('t'), columnId: 'c_backlog', title: 'Coordinate partner outreach & launch announcements', priority: 'medium', dueDate: 'Week 4' },
            ],
          },
        },
        {
          type: 'timeline',
          title: 'Launch Milestones',
          config: { span: 'half' },
          order: 1,
          data: {
            milestones: [
              { id: createId('m'), title: 'Foundation & Messaging Lock', date: '2026-12-05', phase: 'Phase 01', progress: 75, status: 'in_progress' },
              { id: createId('m'), title: 'Closed Beta Cohort', date: '2026-12-16', phase: 'Phase 02', progress: 25, status: 'planned' },
              { id: createId('m'), title: 'Public Release', date: '2027-01-05', phase: 'Phase 03', progress: 0, status: 'planned' },
            ],
          },
        },
        {
          type: 'budget',
          title: 'Launch Budget',
          config: { span: 'half' },
          order: 2,
          data: {
            currency: '$',
            totalBudget: 15000,
            entries: [
              { id: createId('b'), item: 'Infrastructure & Hosting', category: 'Tech', amount: 1400, status: 'committed' },
              { id: createId('b'), item: 'Brand & Media Production', category: 'Design', amount: 3800, status: 'planned' },
              { id: createId('b'), item: 'Launch Distribution & Events', category: 'Marketing', amount: 2600, status: 'planned' },
            ],
          },
        },
        {
          type: 'research',
          title: 'Market & Competitor Brief',
          config: { span: 'half' },
          order: 3,
          data: {
            topicSummary: `Strategic landscape and positioning notes for ${derivedTitle}.`,
            sections: [
              {
                id: createId('rs'),
                heading: 'Differentiation Wedge',
                content: 'Focus on immediate clarity and low-friction onboarding where incumbents feel bloated.',
                keyTakeaway: 'Lead with a tangible interactive workflow.',
              },
            ],
            sources: [
              { id: createId('src'), title: 'Target Segment Notes', reference: 'Initial Discovery Brief', verified: true },
            ],
          },
        },
        {
          type: 'notes',
          title: 'Founder Scratchpad',
          config: { span: 'half' },
          order: 4,
          data: {
            lastSavedAt: new Date().toISOString(),
            content: `Launch Objectives for ${derivedTitle}:\n- Validate core promise with 15 early users.\n- Keep scope tight for initial release.${contextNote}`,
          },
        },
      ],
    };
  }

  if (intent === 'travel') {
    const isJapan = /\bjapan\b/i.test(prompt);
    return {
      name: isJapan ? 'Japan Expedition' : derivedTitle || 'Travel Plan',
      description: `Curated itinerary, schedule, budget, and place directory for: "${prompt.trim()}"`,
      type: 'travel',
      category: 'Planning',
      previewKind: 'adaptive',
      rationale: 'Assembled Itinerary Timeline, Trip Calendar, Travel Budget, Places Matrix, and Packing Checklist.',
      widgets: [
        {
          type: 'timeline',
          title: 'Itinerary Sequence',
          config: { span: 'half' },
          order: 0,
          data: {
            milestones: isJapan
              ? [
                  { id: createId('m'), title: 'Tokyo · Shibuya, Aoyama & Design Museums', date: '2026-12-10', phase: 'Days 1–4', progress: 100, status: 'completed' },
                  { id: createId('m'), title: 'Hakone · Ryokan & Alpine Transit', date: '2026-12-14', phase: 'Days 5–6', progress: 50, status: 'in_progress' },
                  { id: createId('m'), title: 'Kyoto · Temples, Craft Districts & Tea', date: '2026-12-16', phase: 'Days 7–10', progress: 0, status: 'planned' },
                ]
              : [
                  { id: createId('m'), title: 'Arrival & Orientation', date: '2026-12-10', phase: 'Phase 1', progress: 60, status: 'in_progress' },
                  { id: createId('m'), title: 'Core Exploration Days', date: '2026-12-13', phase: 'Phase 2', progress: 0, status: 'planned' },
                  { id: createId('m'), title: 'Return & Wrap-Up', date: '2026-12-17', phase: 'Phase 3', progress: 0, status: 'planned' },
                ],
          },
        },
        {
          type: 'budget',
          title: 'Travel Budget',
          config: { span: 'half' },
          order: 1,
          data: {
            currency: '$',
            totalBudget: 4800,
            entries: [
              { id: createId('b'), item: 'Flights & Rail Pass', category: 'Transit', amount: 1650, status: 'paid' },
              { id: createId('b'), item: 'Accommodations', category: 'Lodging', amount: 1450, status: 'committed' },
              { id: createId('b'), item: 'Dining, Museums & Local Transit', category: 'Daily', amount: 950, status: 'planned' },
            ],
          },
        },
        {
          type: 'table',
          title: 'Places & Reservations',
          config: { span: 'half' },
          order: 2,
          data: {
            columns: ['Destination', 'District', 'Priority', 'Booking Status'],
            rows: isJapan
              ? [
                  { id: createId('r'), cells: ['21_21 Design Sight', 'Roppongi, Tokyo', 'High', 'Open Entry'] },
                  { id: createId('r'), cells: ['Kiyomizu-dera Morning Walk', 'Higashiyama, Kyoto', 'High', 'Planned 07:00'] },
                  { id: createId('r'), cells: ['Koffee Mameya', 'Omotesando, Tokyo', 'Medium', 'Reserve'] },
                ]
              : [
                  { id: createId('r'), cells: ['Primary Landmark', 'Central', 'High', 'To Book'] },
                  { id: createId('r'), cells: ['Neighborhood Walk', 'Old Town', 'Medium', 'Flexible'] },
                ],
          },
        },
        {
          type: 'calendar',
          title: 'Trip Dates',
          config: { span: 'half' },
          order: 3,
          data: {
            month: 11,
            year: 2026,
            events: [
              { id: createId('e'), title: 'Outbound Flight', date: '2026-12-10', time: '09:30', category: 'Transit' },
              { id: createId('e'), title: 'Hotel Check-In', date: '2026-12-11', time: '15:00', category: 'Stay' },
              { id: createId('e'), title: 'Return Flight', date: '2026-12-18', time: '17:45', category: 'Transit' },
            ],
          },
        },
        {
          type: 'checklist',
          title: 'Pre-Departure Checklist',
          config: { span: 'full' },
          order: 4,
          data: {
            items: [
              { id: createId('c'), text: 'Confirm passport validity & digital travel documents', completed: true },
              { id: createId('c'), text: 'Activate international eSIM & offline maps', completed: false },
              { id: createId('c'), text: 'Reserve regional rail seats & museum tickets', completed: false },
            ],
          },
        },
      ],
    };
  }

  if (intent === 'study') {
    return {
      name: derivedTitle || 'Study Roadmap',
      description: `Structured learning workspace generated for: "${prompt.trim()}"`,
      type: 'study',
      category: 'Education',
      previewKind: 'knowledge',
      rationale: 'Configured Task Board, Study Calendar, Mastery Chart, Checklist, and Synthesis Notes for structured learning.',
      widgets: [
        {
          type: 'task_board',
          title: 'Study Modules',
          config: { span: 'full' },
          order: 0,
          data: {
            columns: [
              { id: 'st_queue', title: 'To Study' },
              { id: 'st_active', title: 'In Review' },
              { id: 'st_mastered', title: 'Mastered' },
            ],
            tasks: [
              { id: createId('t'), columnId: 'st_mastered', title: 'Foundational concepts & terminology', priority: 'high' },
              { id: createId('t'), columnId: 'st_active', title: 'Problem sets & practical exercises', priority: 'high' },
              { id: createId('t'), columnId: 'st_queue', title: 'Timed mock assessment & review', priority: 'medium' },
            ],
          },
        },
        {
          type: 'calendar',
          title: 'Study & Exam Dates',
          config: { span: 'half' },
          order: 1,
          data: {
            month: 11,
            year: 2026,
            events: [
              { id: createId('e'), title: 'Core Review Session', date: '2026-12-03', time: '18:00', category: 'Study' },
              { id: createId('e'), title: 'Practice Checkpoint', date: '2026-12-10', time: '14:00', category: 'Quiz' },
            ],
          },
        },
        {
          type: 'chart',
          title: 'Progress Overview',
          config: { span: 'half' },
          order: 2,
          data: {
            chartType: 'bar',
            subtitle: 'Estimated mastery by unit (%)',
            unit: '%',
            series: [
              { id: createId('p'), label: 'Unit 01', value: 90 },
              { id: createId('p'), label: 'Unit 02', value: 70 },
              { id: createId('p'), label: 'Unit 03', value: 45 },
              { id: createId('p'), label: 'Unit 04', value: 25 },
            ],
          },
        },
        {
          type: 'checklist',
          title: 'Weekly Study Habits',
          config: { span: 'half' },
          order: 3,
          data: {
            items: [
              { id: createId('c'), text: 'Summarize key lecture takeaways in own words', completed: true },
              { id: createId('c'), text: 'Complete 3 practice problems without hints', completed: false },
            ],
          },
        },
        {
          type: 'notes',
          title: 'Study Notes',
          config: { span: 'half' },
          order: 4,
          data: {
            lastSavedAt: new Date().toISOString(),
            content: `Focus Area: ${derivedTitle}\n\nKey questions to resolve this week:\n1. What are the core mental models?\n2. Which edge cases require extra drills?${contextNote}`,
          },
        },
      ],
    };
  }

  if (intent === 'research') {
    return {
      name: derivedTitle || 'Research Synthesis',
      description: `Investigation workspace generated for: "${prompt.trim()}"`,
      type: 'research',
      category: 'Research',
      previewKind: 'knowledge',
      rationale: 'Initialized Research Dossier, Sources Table, Working Document, and Field Notes for deep inquiry.',
      widgets: [
        {
          type: 'research',
          title: 'Research Dossier',
          config: { span: 'half' },
          order: 0,
          data: {
            topicSummary: `Structured investigation into ${derivedTitle}.`,
            sections: [
              {
                id: createId('rs'),
                heading: 'Core Questions & Hypotheses',
                content: 'Map foundational architectures, key trade-offs, and measurable performance boundaries.',
                keyTakeaway: 'Separate primary empirical evidence from commentary.',
              },
              {
                id: createId('rs'),
                heading: 'Emerging Patterns',
                content: 'Synthesize recurring themes across primary technical papers and field reports.',
                keyTakeaway: 'Identify where consensus holds vs. where assumptions break.',
              },
            ],
            sources: [
              { id: createId('src'), title: 'Primary Technical Specification', reference: 'Reference Draft · 2026', verified: true },
              { id: createId('src'), title: 'Comparative Benchmark Study', reference: 'Pending Verification', verified: false },
            ],
          },
        },
        {
          type: 'document',
          title: 'Synthesis Monograph',
          config: { span: 'half' },
          order: 1,
          data: {
            subtitle: `Executive Working Draft · ${derivedTitle}`,
            blocks: [
              { id: createId('b'), type: 'heading', content: '1. Context & Scope' },
              { id: createId('b'), type: 'paragraph', content: `This document captures evolving findings for "${prompt.trim()}". Edit blocks directly as new evidence arrives.` },
              { id: createId('b'), type: 'callout', content: 'Next step: verify at least three independent primary sources in the Sources Table.' },
            ],
          },
        },
        {
          type: 'table',
          title: 'Sources & Evidence Matrix',
          config: { span: 'half' },
          order: 2,
          data: {
            columns: ['Source', 'Type', 'Credibility', 'Key Signal'],
            rows: [
              { id: createId('r'), cells: ['Primary Paper #1', 'Academic', 'High', 'Baseline architecture'] },
              { id: createId('r'), cells: ['Industry Case Study', 'Applied', 'Medium', 'Operational constraints'] },
            ],
          },
        },
        {
          type: 'notes',
          title: 'Field & Reading Notes',
          config: { span: 'half' },
          order: 3,
          data: {
            lastSavedAt: new Date().toISOString(),
            content: `Open Threads:\n- Cross-check methodology assumptions.\n- Collect quantitative comparisons.${contextNote}`,
          },
        },
      ],
    };
  }

  if (intent === 'finance') {
    return {
      name: derivedTitle || 'Financial Plan',
      description: `Budgeting and allocation workspace for: "${prompt.trim()}"`,
      type: 'finance',
      category: 'Personal',
      previewKind: 'strategy',
      rationale: 'Built Budget Tracker, Allocation Chart, Ledger Table, and Action Checklist.',
      widgets: [
        {
          type: 'budget',
          title: 'Budget Ledger',
          config: { span: 'half' },
          order: 0,
          data: {
            currency: '$',
            totalBudget: 6000,
            entries: [
              { id: createId('b'), item: 'Core Fixed Obligations', category: 'Fixed', amount: 2200, status: 'paid' },
              { id: createId('b'), item: 'Long-Term Savings', category: 'Reserve', amount: 1400, status: 'committed' },
              { id: createId('b'), item: 'Discretionary & Variable', category: 'Flexible', amount: 900, status: 'planned' },
            ],
          },
        },
        {
          type: 'chart',
          title: 'Category Distribution',
          config: { span: 'half' },
          order: 1,
          data: {
            chartType: 'bar',
            subtitle: 'Allocation across categories ($)',
            unit: '$',
            series: [
              { id: createId('p'), label: 'Fixed', value: 2200 },
              { id: createId('p'), label: 'Reserve', value: 1400 },
              { id: createId('p'), label: 'Flexible', value: 900 },
            ],
          },
        },
        {
          type: 'checklist',
          title: 'Financial Review Actions',
          config: { span: 'full' },
          order: 2,
          data: {
            items: [
              { id: createId('c'), text: 'Reconcile monthly recurring expenses', completed: false },
              { id: createId('c'), text: 'Verify savings target contribution', completed: true },
            ],
          },
        },
      ],
    };
  }

  // Default / Project / Creative / General
  return {
    name: derivedTitle || 'Project Workspace',
    description: `Adaptive workspace structured around: "${prompt.trim()}"`,
    type: intent,
    category: intent === 'creative' ? 'Creative' : 'Productivity',
    previewKind: intent === 'creative' ? 'prototype' : 'adaptive',
    rationale: 'Composed Task Board, Milestone Timeline, Progress Chart, and Working Notes tailored to your prompt.',
    widgets: [
      {
        type: 'task_board',
        title: 'Execution Board',
        config: { span: 'full' },
        order: 0,
        data: {
          columns: [
            { id: 'g_todo', title: 'To Do' },
            { id: 'g_doing', title: 'In Progress' },
            { id: 'g_done', title: 'Done' },
          ],
          tasks: [
            { id: createId('t'), columnId: 'g_done', title: 'Capture initial intention & scope', priority: 'medium' },
            { id: createId('t'), columnId: 'g_doing', title: `Define primary deliverables for ${derivedTitle}`, priority: 'high' },
            { id: createId('t'), columnId: 'g_todo', title: 'Review timeline milestones & dependencies', priority: 'medium' },
          ],
        },
      },
      {
        type: 'timeline',
        title: 'Key Milestones',
        config: { span: 'half' },
        order: 1,
        data: {
          milestones: [
            { id: createId('m'), title: 'Scope & Architecture Lock', date: '2026-12-04', phase: 'Phase 01', progress: 65, status: 'in_progress' },
            { id: createId('m'), title: 'Core Deliverable Review', date: '2026-12-15', phase: 'Phase 02', progress: 15, status: 'planned' },
          ],
        },
      },
      {
        type: 'notes',
        title: 'Workspace Brief & Notes',
        config: { span: 'half' },
        order: 2,
        data: {
          lastSavedAt: new Date().toISOString(),
          content: `Intent:\n${prompt.trim()}\n\nNext Actions:\n- Refine tasks on the execution board.\n- Add specialized widgets (Budget, Table, Calendar, Research) as the work evolves.${contextNote}`,
        },
      },
    ],
  };
}
