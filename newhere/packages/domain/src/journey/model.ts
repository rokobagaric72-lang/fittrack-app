import type {
  AuthorityId,
  DateAnchor,
  DeadlineKind,
  GermanState,
  IsoDate,
  LocalizedText,
  Phase,
  Priority,
  ProgressKey,
  TaskCategory,
  TaskStatus,
} from '../types';
import type { Condition, ProfileField } from './conditions';

export interface DeadlineRule {
  /** The life event this deadline is measured from. Never defaults to the entry date. */
  anchor: DateAnchor;
  /** Days after (positive) or before (negative) the anchor date. */
  offsetDays: number;
  kind: DeadlineKind;
  /** Human-readable explanation of where the deadline comes from. */
  basis: LocalizedText;
  /** Required when kind === 'legal'. */
  sourceId?: string;
}

export interface TaskTemplate {
  id: string;
  /** Bump when content or rules change; stored with user tasks for traceability. */
  version: number;
  phase: Phase;
  /**
   * If the user has already arrived, tasks from "before arrival" are normally hidden.
   * Tasks marked here stay relevant after arrival and are shown in "first days".
   */
  alsoAfterArrival?: boolean;
  category: TaskCategory;
  priority: Priority;
  estimatedMinutes: number;
  authority?: AuthorityId;
  title: LocalizedText;
  /** Official German term users should look for at authorities, e.g. "Anmeldung". */
  germanTerm?: string;
  description: LocalizedText;
  steps: LocalizedText[];
  requiredDocuments: LocalizedText[];
  sourceIds: string[];
  /** Geographic validity. Omitted states = valid nationwide. */
  scope: { country: 'DE'; states?: GermanState[] };
  appliesWhen: Condition;
  deadline?: DeadlineRule;
  dependsOn: string[];
  /** Onboarding answer that tells us the task is already done. */
  completedWhenProgress?: ProgressKey;
  /** Some tasks are complete when a non-progress field is "yes", e.g. hasVisa. */
  completedWhenField?: ProfileField;
  /** Related guide article id. */
  articleId?: string;
  /** Date an editor last reviewed this task; null = pending expert review. */
  lastReviewedAt: IsoDate | null;
}

export type Applicability = 'applies' | 'needs_verification';

export type ComputedDeadline =
  | {
      status: 'computed';
      kind: DeadlineKind;
      anchor: DateAnchor;
      dueDate: IsoDate;
      basis: LocalizedText;
      sourceId?: string;
    }
  | {
      status: 'missing_anchor';
      kind: DeadlineKind;
      anchor: DateAnchor;
      basis: LocalizedText;
      sourceId?: string;
    };

export interface JourneyTask {
  templateId: string;
  templateVersion: number;
  /** Phase used for display (may differ from template phase after arrival). */
  phase: Phase;
  applicability: Applicability;
  /** Fields the user could answer to resolve "needs verification". */
  verificationFields: ProfileField[];
  deadline: ComputedDeadline | null;
  /** Status suggested by onboarding answers, used when the user has not set one. */
  initialStatus: TaskStatus;
  dependsOn: string[];
}

export interface Journey {
  generatedFor: IsoDate;
  engineVersion: number;
  tasks: JourneyTask[];
}

/** User-controlled state of a task (persisted in user_tasks). */
export interface UserTaskState {
  templateId: string;
  status: TaskStatus;
  /** ISO timestamp of the last change (used for sync conflict resolution). */
  updatedAt: string;
  note?: string;
}

export type Urgency = 'overdue' | 'due_soon' | 'upcoming' | 'none';

export interface TaskView extends JourneyTask {
  status: TaskStatus;
  /** Ids of applicable dependencies that are not completed yet. */
  blockedBy: string[];
  daysUntilDue: number | null;
  urgency: Urgency;
}
