import type { WidgetInstance, WidgetType } from '../../types/workspace';
import type { WorkspacePlan } from '../../types/ai';
import { createId } from '../../utils/id';

const VALID_WIDGET_TYPES = new Set<WidgetType>([
  'task_board',
  'checklist',
  'notes',
  'timeline',
  'calendar',
  'chart',
  'table',
  'budget',
  'research',
  'document',
]);

const VALID_SPANS = new Set(['full', 'half', 'third']);

export function validateWorkspacePlan(plan: WorkspacePlan): {
  valid: boolean;
  widgets: WidgetInstance[];
  error?: string;
} {
  if (!plan || typeof plan.name !== 'string' || !plan.name.trim()) {
    return { valid: false, widgets: [], error: 'Workspace plan missing a valid name.' };
  }

  if (!Array.isArray(plan.widgets)) {
    return { valid: false, widgets: [], error: 'Workspace plan widgets must be an array.' };
  }

  const sanitizedWidgets: WidgetInstance[] = [];

  for (let i = 0; i < plan.widgets.length; i++) {
    const raw = plan.widgets[i];
    if (!raw || !VALID_WIDGET_TYPES.has(raw.type)) {
      continue;
    }

    const span = VALID_SPANS.has(raw.config?.span) ? raw.config.span : 'half';

    sanitizedWidgets.push({
      id: createId('wdg'),
      type: raw.type,
      title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : 'Untitled Module',
      config: { span },
      data: raw.data,
      order: typeof raw.order === 'number' ? raw.order : i,
    } as WidgetInstance);
  }

  if (sanitizedWidgets.length === 0) {
    return { valid: false, widgets: [], error: 'No valid widget definitions found in plan.' };
  }

  return {
    valid: true,
    widgets: sanitizedWidgets,
  };
}

export type ValidatedPlanResult = ReturnType<typeof validateWorkspacePlan>;
export type { WorkspacePlan };
