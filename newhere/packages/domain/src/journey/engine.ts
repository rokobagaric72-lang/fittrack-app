import { addDays, diffDays } from '../dates';
import type { IsoDate, OnboardingProfile, Phase, Priority, TaskStatus } from '../types';
import { PHASES } from '../types';
import { TASK_CATALOG } from './catalog';
import { evaluate, readField, type ProfileField } from './conditions';
import type {
  ComputedDeadline,
  Journey,
  JourneyTask,
  TaskTemplate,
  TaskView,
  Urgency,
  UserTaskState,
} from './model';

/**
 * The Journey Engine.
 *
 * Pure and deterministic: the same profile, date and catalogue always produce
 * the same journey. No network, no randomness, no AI. Legally relevant duties
 * and deadlines come exclusively from the reviewed rule catalogue.
 */
export const ENGINE_VERSION = 1;

/** Days before a deadline at which a task is considered "due soon". */
export const DUE_SOON_DAYS = 14;

const PRIORITY_RANK: Record<Priority, number> = { critical: 0, high: 1, medium: 2, low: 3 };
const URGENCY_RANK: Record<Urgency, number> = { overdue: 0, due_soon: 1, upcoming: 2, none: 3 };
const DONE: ReadonlySet<TaskStatus> = new Set<TaskStatus>(['completed', 'not_applicable']);
const WAITING: ReadonlySet<TaskStatus> = new Set<TaskStatus>(['waiting_appointment', 'waiting_documents']);

function hasArrived(profile: OnboardingProfile): boolean {
  return profile.situation === 'just_arrived' || profile.situation === 'living';
}

function displayPhase(template: TaskTemplate, profile: OnboardingProfile): Phase | null {
  if (template.phase !== 'before_arrival' || !hasArrived(profile)) return template.phase;
  return template.alsoAfterArrival ? 'first_days' : null;
}

export function computeDeadline(template: TaskTemplate, profile: OnboardingProfile): ComputedDeadline | null {
  const rule = template.deadline;
  if (!rule) return null;
  const base = {
    kind: rule.kind,
    anchor: rule.anchor,
    basis: rule.basis,
    ...(rule.sourceId ? { sourceId: rule.sourceId } : {}),
  };
  const anchorDate = profile.dates[rule.anchor];
  if (!anchorDate) return { status: 'missing_anchor', ...base };
  return { status: 'computed', ...base, dueDate: addDays(anchorDate, rule.offsetDays) };
}

function isCompletedByAnswers(template: TaskTemplate, profile: OnboardingProfile): boolean {
  if (template.completedWhenProgress && profile.progress[template.completedWhenProgress] === 'yes') return true;
  if (template.completedWhenField && readField(profile, template.completedWhenField) === 'yes') return true;
  return false;
}

export function generateJourney(
  profile: OnboardingProfile,
  today: IsoDate,
  catalog: readonly TaskTemplate[] = TASK_CATALOG,
): Journey {
  const tasks: JourneyTask[] = [];

  for (const template of catalog) {
    const phase = displayPhase(template, profile);
    if (!phase) continue;

    const evaluation = evaluate(template.appliesWhen, profile);
    if (evaluation.result === 'no') continue;

    const verificationFields: ProfileField[] = [...evaluation.unknownFields];
    let applicability: JourneyTask['applicability'] = evaluation.result === 'yes' ? 'applies' : 'needs_verification';

    // Geographic scope: state-specific tasks need a known, matching state.
    const states = template.scope.states;
    if (states && states.length > 0) {
      const state = profile.location.state;
      if (state && !states.includes(state)) continue;
      if (!state) applicability = 'needs_verification';
    }

    const completed = isCompletedByAnswers(template, profile);
    const initialStatus: TaskStatus = completed
      ? 'completed'
      : applicability === 'needs_verification'
        ? 'needs_verification'
        : 'not_started';

    tasks.push({
      templateId: template.id,
      templateVersion: template.version,
      phase,
      applicability,
      verificationFields,
      deadline: computeDeadline(template, profile),
      initialStatus,
      dependsOn: template.dependsOn,
    });
  }

  // Dependencies only count if the dependency is part of this user's journey.
  const included = new Set(tasks.map((t) => t.templateId));
  for (const task of tasks) task.dependsOn = task.dependsOn.filter((id) => included.has(id));

  tasks.sort((a, b) => PHASES.indexOf(a.phase) - PHASES.indexOf(b.phase));
  return { generatedFor: today, engineVersion: ENGINE_VERSION, tasks };
}

function urgencyOf(status: TaskStatus, daysUntilDue: number | null): Urgency {
  if (DONE.has(status) || daysUntilDue === null) return 'none';
  if (daysUntilDue < 0) return 'overdue';
  if (daysUntilDue <= DUE_SOON_DAYS) return 'due_soon';
  return 'upcoming';
}

export function deriveTaskViews(
  journey: Journey,
  states: Readonly<Record<string, UserTaskState | undefined>>,
  today: IsoDate,
): TaskView[] {
  const statusOf = (task: JourneyTask): TaskStatus => states[task.templateId]?.status ?? task.initialStatus;
  const statusById = new Map(journey.tasks.map((t) => [t.templateId, statusOf(t)]));

  return journey.tasks.map((task) => {
    const status = statusOf(task);
    const blockedBy = task.dependsOn.filter((id) => !DONE.has(statusById.get(id) ?? 'not_started'));
    const daysUntilDue = task.deadline?.status === 'computed' ? diffDays(today, task.deadline.dueDate) : null;
    return { ...task, status, blockedBy, daysUntilDue, urgency: urgencyOf(status, daysUntilDue) };
  });
}

function catalogIndex(id: string, catalog: readonly TaskTemplate[]): number {
  const index = catalog.findIndex((t) => t.id === id);
  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

function priorityOf(id: string, catalog: readonly TaskTemplate[]): Priority {
  return catalog.find((t) => t.id === id)?.priority ?? 'low';
}

/** Deterministic ordering of open tasks by urgency, priority, phase and catalogue order. */
export function sortByImportance(views: TaskView[], catalog: readonly TaskTemplate[] = TASK_CATALOG): TaskView[] {
  return [...views].sort(
    (a, b) =>
      URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency] ||
      PRIORITY_RANK[priorityOf(a.templateId, catalog)] - PRIORITY_RANK[priorityOf(b.templateId, catalog)] ||
      PHASES.indexOf(a.phase) - PHASES.indexOf(b.phase) ||
      (a.daysUntilDue ?? Infinity) - (b.daysUntilDue ?? Infinity) ||
      catalogIndex(a.templateId, catalog) - catalogIndex(b.templateId, catalog),
  );
}

/** The single most sensible next step: open, not blocked, not waiting on someone else. */
export function nextBestAction(views: TaskView[], catalog: readonly TaskTemplate[] = TASK_CATALOG): TaskView | null {
  const actionable = views.filter((v) => !DONE.has(v.status) && !WAITING.has(v.status) && v.blockedBy.length === 0);
  return sortByImportance(actionable, catalog)[0] ?? null;
}

export interface JourneyProgress {
  total: number;
  completed: number;
  open: number;
  percent: number;
  byPhase: Record<Phase, { total: number; completed: number }>;
}

export function computeProgress(views: TaskView[]): JourneyProgress {
  const relevant = views.filter((v) => v.status !== 'not_applicable');
  const completed = relevant.filter((v) => v.status === 'completed').length;
  const byPhase = Object.fromEntries(PHASES.map((p) => [p, { total: 0, completed: 0 }])) as JourneyProgress['byPhase'];
  for (const v of relevant) {
    byPhase[v.phase].total += 1;
    if (v.status === 'completed') byPhase[v.phase].completed += 1;
  }
  return {
    total: relevant.length,
    completed,
    open: relevant.length - completed,
    percent: relevant.length === 0 ? 0 : Math.round((completed / relevant.length) * 100),
    byPhase,
  };
}

/** Open tasks with a computed deadline, soonest first. */
export function upcomingDeadlines(views: TaskView[], limit = 5): TaskView[] {
  return views
    .filter((v) => !DONE.has(v.status) && v.deadline?.status === 'computed')
    .sort((a, b) => (a.daysUntilDue ?? 0) - (b.daysUntilDue ?? 0))
    .slice(0, limit);
}
