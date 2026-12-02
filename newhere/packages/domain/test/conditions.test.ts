import { describe, expect, it } from 'vitest';
import { evaluate, when } from '../src';
import { persona } from './fixtures';

describe('three-valued condition evaluation', () => {
  const p = persona({ citizenship: 'unknown', purpose: 'study', goals: ['german'], dates: { moveIn: '2026-01-01' } });

  it('matches explicit values', () => {
    expect(evaluate(when.is('purpose', ['study']), p).result).toBe('yes');
    expect(evaluate(when.is('purpose', ['work']), p).result).toBe('no');
  });
  it('propagates unknown with the field name', () => {
    expect(evaluate(when.is('citizenship', ['third_country']), p)).toEqual({ result: 'unknown', unknownFields: ['citizenship'] });
  });
  it('honours ifUnknown policies', () => {
    expect(evaluate(when.is('citizenship', ['third_country'], 'no'), p).result).toBe('no');
    expect(evaluate(when.is('progress.hasChildren', ['yes'], 'no'), p).result).toBe('no');
  });
  it('explicitly listed "unknown" is a match', () => {
    expect(evaluate(when.is('citizenship', ['unknown']), p).result).toBe('yes');
  });
  it('all/any/not follow Kleene logic', () => {
    const unknown = when.is('citizenship', ['third_country']);
    expect(evaluate(when.all(when.is('purpose', ['work']), unknown), p).result).toBe('no');
    expect(evaluate(when.all(when.is('purpose', ['study']), unknown), p).result).toBe('unknown');
    expect(evaluate(when.any(when.is('purpose', ['study']), unknown), p).result).toBe('yes');
    expect(evaluate(when.any(when.is('purpose', ['work']), unknown), p).result).toBe('unknown');
    expect(evaluate(when.not(unknown), p).result).toBe('unknown');
    expect(evaluate(when.not(when.is('purpose', ['study'])), p).result).toBe('no');
  });
  it('supports goals and dates', () => {
    expect(evaluate(when.goal('german'), p).result).toBe('yes');
    expect(evaluate(when.goal('housing'), p).result).toBe('no');
    expect(evaluate(when.hasDate('moveIn'), p).result).toBe('yes');
    expect(evaluate(when.hasDate('workStart'), p).result).toBe('no');
  });
});
