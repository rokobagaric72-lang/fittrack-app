import type { TaskStatus } from '../types';
import { TASK_STATUSES } from '../types';
import type { UserTaskState } from './model';

/** "needs_verification" is assigned by the engine only; users resolve it by choosing another status. */
export const USER_SETTABLE_STATUSES: readonly TaskStatus[] = TASK_STATUSES.filter((s) => s !== 'needs_verification');

export function canTransition(from: TaskStatus, to: TaskStatus): boolean {
  if (from === to) return false;
  return USER_SETTABLE_STATUSES.includes(to);
}

export class InvalidTransitionError extends Error {
  constructor(from: TaskStatus, to: TaskStatus) {
    super(`Invalid task status transition: ${from} → ${to}`);
    this.name = 'InvalidTransitionError';
  }
}

export function transition(
  templateId: string,
  from: TaskStatus,
  to: TaskStatus,
  now: Date,
  note?: string,
): UserTaskState {
  if (!canTransition(from, to)) throw new InvalidTransitionError(from, to);
  return { templateId, status: to, updatedAt: now.toISOString(), ...(note ? { note } : {}) };
}
