import { describe, expect, it } from 'vitest';
import { canTransition, InvalidTransitionError, mergeTaskStates, transition, USER_SETTABLE_STATUSES } from '../src';

describe('status transitions', () => {
  it('users cannot set needs_verification', () => {
    expect(USER_SETTABLE_STATUSES).not.toContain('needs_verification');
    expect(canTransition('not_started', 'needs_verification')).toBe(false);
  });
  it('users can resolve needs_verification', () => {
    expect(canTransition('needs_verification', 'not_applicable')).toBe(true);
    expect(canTransition('needs_verification', 'in_progress')).toBe(true);
  });
  it('rejects no-op transitions', () => {
    expect(() => transition('x', 'completed', 'completed', new Date())).toThrow(InvalidTransitionError);
  });
  it('creates a timestamped state', () => {
    const s = transition('register_address', 'not_started', 'completed', new Date('2026-12-02T10:00:00Z'));
    expect(s).toEqual({ templateId: 'register_address', status: 'completed', updatedAt: '2026-12-02T10:00:00.000Z' });
  });
});

describe('sync merge', () => {
  const s = (id: string, status: 'completed' | 'in_progress', updatedAt: string) => ({ templateId: id, status, updatedAt });
  it('last write wins and newer local changes are pushed', () => {
    const local = {
      a: s('a', 'completed', '2026-12-02T10:00:00Z'),
      b: s('b', 'in_progress', '2026-12-01T10:00:00Z'),
      c: s('c', 'completed', '2026-12-01T00:00:00Z'),
    };
    const remote = { a: s('a', 'in_progress', '2026-12-01T10:00:00Z'), b: s('b', 'completed', '2026-12-02T10:00:00Z') };
    const { merged, toPush } = mergeTaskStates(local, remote);
    expect(merged.a?.status).toBe('completed');
    expect(merged.b?.status).toBe('completed');
    expect(merged.c?.status).toBe('completed');
    expect(toPush.map((x) => x.templateId).sort()).toEqual(['a', 'c']);
  });
  it('remote wins on equal timestamps', () => {
    const t = '2026-12-02T10:00:00Z';
    const { merged, toPush } = mergeTaskStates({ a: s('a', 'completed', t) }, { a: s('a', 'in_progress', t) });
    expect(merged.a?.status).toBe('in_progress');
    expect(toPush).toHaveLength(0);
  });
});
