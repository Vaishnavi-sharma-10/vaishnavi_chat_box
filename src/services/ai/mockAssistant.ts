import type { AssistantResponse } from '../../types/ai';
import type { BudgetData, ChecklistData, TaskBoardData, TimelineData, Workspace } from '../../types/workspace';
import { createId } from '../../utils/id';
import { formatCurrency } from '../../utils/format';

function buildWorkspaceSummary(workspace: Workspace, detailed: boolean): string {
  const widgetCount = workspace.widgets.length;
  const taskBoards = workspace.widgets.filter((w) => w.type === 'task_board');
  const checklists = workspace.widgets.filter((w) => w.type === 'checklist');
  const timelines = workspace.widgets.filter((w) => w.type === 'timeline');
  const budgets = workspace.widgets.filter((w) => w.type === 'budget');

  let totalTasks = 0;
  let completedTasks = 0;
  taskBoards.forEach((b) => {
    const data = b.data as TaskBoardData;
    totalTasks += data.tasks.length;
    const doneCol = data.columns[data.columns.length - 1];
    if (doneCol) {
      completedTasks += data.tasks.filter((t) => t.columnId === doneCol.id).length;
    }
  });

  let checkTotal = 0;
  let checkDone = 0;
  checklists.forEach((c) => {
    const data = c.data as ChecklistData;
    checkTotal += data.items.length;
    checkDone += data.items.filter((i) => i.completed).length;
  });

  const parts: string[] = [
    `Workspace "${workspace.name}" currently holds ${widgetCount} active module${widgetCount === 1 ? '' : 's'}.`,
  ];

  if (totalTasks > 0) {
    parts.push(`Tasks: ${completedTasks} of ${totalTasks} in final stage.`);
  }
  if (checkTotal > 0) {
    parts.push(`Checklist items: ${checkDone}/${checkTotal} completed.`);
  }
  if (timelines.length > 0) {
    const ms = (timelines[0].data as TimelineData).milestones;
    parts.push(`Timeline tracks ${ms.length} milestone${ms.length === 1 ? '' : 's'}.`);
  }
  if (budgets.length > 0) {
    const bData = budgets[0].data as BudgetData;
    const allocated = bData.entries.reduce((acc, e) => acc + e.amount, 0);
    parts.push(
      `Budget: ${formatCurrency(allocated, bData.currency)} allocated of ${formatCurrency(bData.totalBudget, bData.currency)}.`
    );
  }

  if (detailed) {
    const names = workspace.widgets.map((w) => w.title).join(', ');
    parts.push(`Modules present: ${names || 'None yet'}.`);
  }

  return parts.join(' ');
}

export function runLocalAssistant(
  prompt: string,
  workspace: Workspace,
  verbosity: 'concise' | 'detailed' = 'concise'
): AssistantResponse {
  const p = prompt.toLowerCase().trim();

  if (/\b(summarize|summary|overview|status|recap)\b/.test(p)) {
    return {
      reply: buildWorkspaceSummary(workspace, verbosity === 'detailed'),
      mutation: { type: 'none', summary: 'Generated workspace summary' },
    };
  }

  if (/\b(timeline|milestone|roadmap)\b/.test(p) && /\b(add|create|make|build|insert)\b/.test(p)) {
    return {
      reply: `Added a new Timeline module to "${workspace.name}" with initial phases aligned to your workspace.`,
      appliedAction: 'Added Timeline module',
      mutation: {
        type: 'add_widget',
        summary: 'Add Timeline widget',
        widgetToAdd: {
          type: 'timeline',
          title: `${workspace.name} Timeline`,
          config: { span: 'half' },
          data: {
            milestones: [
              { id: createId('ms'), title: 'Phase 1 · Alignment & Scope', date: '2026-12-06', phase: 'Phase 01', progress: 60, status: 'in_progress' },
              { id: createId('ms'), title: 'Phase 2 · Core Execution', date: '2026-12-16', phase: 'Phase 02', progress: 15, status: 'planned' },
              { id: createId('ms'), title: 'Phase 3 · Delivery & Review', date: '2026-12-28', phase: 'Phase 03', progress: 0, status: 'planned' },
            ],
          },
        },
      },
    };
  }

  if (/\b(checklist|todo list|check list)\b/.test(p) && /\b(add|create|make|insert)\b/.test(p)) {
    return {
      reply: `Added a Checklist module to "${workspace.name}" so you can track key readiness steps.`,
      appliedAction: 'Added Checklist module',
      mutation: {
        type: 'add_widget',
        summary: 'Add Checklist widget',
        widgetToAdd: {
          type: 'checklist',
          title: 'Action Checklist',
          config: { span: 'half' },
          data: {
            items: [
              { id: createId('chk'), text: 'Review workspace priorities and deadlines', completed: false },
              { id: createId('chk'), text: 'Confirm next milestone owner', completed: false },
              { id: createId('chk'), text: 'Archive completed deliverables', completed: false },
            ],
          },
        },
      },
    };
  }

  if (/\b(research|sources|dossier)\b/.test(p) && /\b(add|create|make|insert)\b/.test(p)) {
    return {
      reply: `Added a Research Dossier module to "${workspace.name}" for structured synthesis and source verification.`,
      appliedAction: 'Added Research Dossier',
      mutation: {
        type: 'add_widget',
        summary: 'Add Research widget',
        widgetToAdd: {
          type: 'research',
          title: 'Research & Reference Notes',
          config: { span: 'half' },
          data: {
            topicSummary: `Structured research thread for ${workspace.name}.`,
            sections: [
              {
                id: createId('rs'),
                heading: 'Key Findings',
                content: 'Document primary observations, trade-offs, and supporting evidence here.',
                keyTakeaway: 'Link verified references below.',
              },
            ],
            sources: [
              { id: createId('src'), title: 'Primary Reference Slot', reference: 'Add citation or URL note', verified: false },
            ],
          },
        },
      },
    };
  }

  if (/\b(budget|cost|expense|finance)\b/.test(p) && /\b(add|create|make|insert)\b/.test(p)) {
    return {
      reply: `Inserted a Budget Tracker module into "${workspace.name}".`,
      appliedAction: 'Added Budget Tracker',
      mutation: {
        type: 'add_widget',
        summary: 'Add Budget widget',
        widgetToAdd: {
          type: 'budget',
          title: 'Budget Allocation',
          config: { span: 'half' },
          data: {
            currency: '$',
            totalBudget: 5000,
            entries: [
              { id: createId('bd'), item: 'Initial operational allocation', category: 'Core', amount: 1200, status: 'planned' },
            ],
          },
        },
      },
    };
  }

  if (/\b(calendar|schedule)\b/.test(p) && /\b(add|create|make|insert)\b/.test(p)) {
    return {
      reply: `Added a Calendar module to "${workspace.name}" for tracking dated events.`,
      appliedAction: 'Added Calendar module',
      mutation: {
        type: 'add_widget',
        summary: 'Add Calendar widget',
        widgetToAdd: {
          type: 'calendar',
          title: 'Schedule',
          config: { span: 'half' },
          data: {
            month: 11,
            year: 2026,
            events: [
              { id: createId('ev'), title: `${workspace.name} Checkpoint`, date: '2026-12-08', time: '10:00', category: 'Review' },
            ],
          },
        },
      },
    };
  }

  if (/\b(organize|phase|phases|restructure)\b/.test(p)) {
    return {
      reply: `Reorganized your task columns into structured execution phases (Phase 1 · Discovery, Phase 2 · Build, Phase 3 · Ship).`,
      appliedAction: 'Organized tasks into phases',
      mutation: {
        type: 'organize_phases',
        summary: 'Rename task columns to phased workflow',
      },
    };
  }

  if (/\b(layout|rearrange|stack|grid|columns|resize)\b/.test(p)) {
    const nextLayout = workspace.layoutMode === 'grid' ? 'stack' : 'grid';
    return {
      reply:
        nextLayout === 'stack'
          ? 'Switched the workspace canvas to Focused Stack layout so each module spans full width for deep editing.'
          : 'Switched the workspace canvas back to Adaptive Grid layout for multi-module side-by-side visibility.',
      appliedAction: `Switched to ${nextLayout === 'stack' ? 'Focused Stack' : 'Adaptive Grid'}`,
      mutation: {
        type: 'toggle_layout',
        summary: `Switch layout to ${nextLayout}`,
        targetLayout: nextLayout,
      },
    };
  }

  if (/\b(update|expand|refresh)\b/.test(p) && /\b(plan|project)\b/.test(p)) {
    return {
      reply: `Updated "${workspace.name}" by adding a follow-up review task to keep your plan current.`,
      appliedAction: 'Added plan review task',
      mutation: {
        type: 'add_task',
        summary: 'Add plan review task',
        taskToAdd: {
          title: `Review & refine ${workspace.name} next milestones`,
          description: 'Generated from workspace plan update request.',
          priority: 'medium',
        },
      },
    };
  }

  if (/\b(add|create|new)\b/.test(p) && /\b(task|item|todo)\b/.test(p)) {
    const extracted = prompt
      .replace(/^(please\s+)?(add|create)\s+(a\s+)?(new\s+)?(task|item|todo)\s*(to\s+the\s+launch\s+plan|to\s+the\s+board|for|about|:)?\s*/i, '')
      .trim();
    const taskTitle =
      extracted.length > 2
        ? extracted.charAt(0).toUpperCase() + extracted.slice(1)
        : `Follow up on ${workspace.name} deliverable`;

    return {
      reply: `Added "${taskTitle}" to your task board.`,
      appliedAction: `Added task: ${taskTitle}`,
      mutation: {
        type: 'add_task',
        summary: 'Add task to board',
        taskToAdd: {
          title: taskTitle,
          priority: /\b(urgent|high|critical)\b/.test(p) ? 'high' : 'medium',
        },
      },
    };
  }

  return {
    reply: `${buildWorkspaceSummary(workspace, true)} You can ask me to: "Add a task to the launch plan", "Create a timeline", "Add a checklist", "Add a research section", "Organize these tasks into phases", or "Change the workspace layout".`,
    mutation: { type: 'none', summary: 'Contextual guidance' },
  };
}
