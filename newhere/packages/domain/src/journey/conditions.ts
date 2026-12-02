import type { DateAnchor, Goal, OnboardingProfile, ProgressKey } from '../types';

/**
 * A small, declarative, JSON-serialisable rule language.
 * Rules can be stored in the database (journey_rules.condition jsonb) and are
 * evaluated deterministically with three-valued logic: yes / no / unknown.
 *
 * "unknown" means: the profile lacks the information needed to decide.
 * Tasks whose applicability is "unknown" are shown as "needs verification"
 * instead of being silently dropped or wrongly asserted.
 */
export type ProfileField =
  | 'situation'
  | 'purpose'
  | 'citizenship'
  | 'hasVisa'
  | 'hasResidencePermit'
  | `progress.${ProgressKey}`;

export type UnknownPolicy = 'unknown' | 'yes' | 'no';

export type Condition =
  | { always: true }
  | { all: Condition[] }
  | { any: Condition[] }
  | { not: Condition }
  /** True when the field value is one of `in`. Values "unknown"/missing follow `ifUnknown` (default "unknown"). */
  | { field: ProfileField; in: string[]; ifUnknown?: UnknownPolicy }
  | { goal: Goal }
  | { hasDate: DateAnchor };

export type Truth = 'yes' | 'no' | 'unknown';

export interface Evaluation {
  result: Truth;
  /** Profile fields whose missing/unknown value made the result uncertain. */
  unknownFields: ProfileField[];
}

export function readField(profile: OnboardingProfile, field: ProfileField): string | undefined {
  if (field.startsWith('progress.')) {
    const key = field.slice('progress.'.length) as ProgressKey;
    return profile.progress[key];
  }
  const value = profile[field as Exclude<ProfileField, `progress.${ProgressKey}`>];
  return typeof value === 'string' ? value : undefined;
}

function isUnknownValue(value: string | undefined): boolean {
  return value === undefined || value === 'unknown';
}

const negate = (t: Truth): Truth => (t === 'yes' ? 'no' : t === 'no' ? 'yes' : 'unknown');

export function evaluate(condition: Condition, profile: OnboardingProfile): Evaluation {
  if ('always' in condition) return { result: 'yes', unknownFields: [] };

  if ('all' in condition) {
    const parts = condition.all.map((c) => evaluate(c, profile));
    if (parts.some((p) => p.result === 'no')) return { result: 'no', unknownFields: [] };
    const unknown = parts.filter((p) => p.result === 'unknown');
    if (unknown.length > 0) return { result: 'unknown', unknownFields: unique(unknown.flatMap((p) => p.unknownFields)) };
    return { result: 'yes', unknownFields: [] };
  }

  if ('any' in condition) {
    const parts = condition.any.map((c) => evaluate(c, profile));
    if (parts.some((p) => p.result === 'yes')) return { result: 'yes', unknownFields: [] };
    const unknown = parts.filter((p) => p.result === 'unknown');
    if (unknown.length > 0) return { result: 'unknown', unknownFields: unique(unknown.flatMap((p) => p.unknownFields)) };
    return { result: 'no', unknownFields: [] };
  }

  if ('not' in condition) {
    const inner = evaluate(condition.not, profile);
    return { result: negate(inner.result), unknownFields: inner.unknownFields };
  }

  if ('goal' in condition) {
    return { result: profile.goals.includes(condition.goal) ? 'yes' : 'no', unknownFields: [] };
  }

  if ('hasDate' in condition) {
    return { result: profile.dates[condition.hasDate] ? 'yes' : 'no', unknownFields: [] };
  }

  // field leaf
  const value = readField(profile, condition.field);
  // An explicit match always wins, also for the literal value "unknown".
  if (value !== undefined && condition.in.includes(value)) return { result: 'yes', unknownFields: [] };
  if (isUnknownValue(value)) {
    const policy = condition.ifUnknown ?? 'unknown';
    if (policy === 'unknown') return { result: 'unknown', unknownFields: [condition.field] };
    return { result: policy, unknownFields: [] };
  }
  return { result: 'no', unknownFields: [] };
}

function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}

/** Convenience builders that keep the task catalogue readable. */
export const when = {
  always: { always: true } as Condition,
  all: (...all: Condition[]): Condition => ({ all }),
  any: (...any: Condition[]): Condition => ({ any }),
  not: (c: Condition): Condition => ({ not: c }),
  is: (field: ProfileField, values: string[], ifUnknown?: UnknownPolicy): Condition =>
    ifUnknown ? { field, in: values, ifUnknown } : { field, in: values },
  goal: (goal: Goal): Condition => ({ goal }),
  hasDate: (anchor: DateAnchor): Condition => ({ hasDate: anchor }),
};
