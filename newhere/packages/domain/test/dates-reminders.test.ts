import { describe, expect, it } from 'vitest';
import { addDays, computeReminderOccurrences, diffDays, isValidIsoDate, localIsoDate } from '../src';

describe('calendar date arithmetic', () => {
  it('validates ISO dates', () => {
    expect(isValidIsoDate('2026-02-28')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2028-02-29')).toBe(true);
    expect(isValidIsoDate('26-1-1')).toBe(false);
  });
  it('adds days across month, year and DST boundaries', () => {
    expect(addDays('2026-03-20', 14)).toBe('2026-04-03'); // spans the CET→CEST switch (29 March)
    expect(addDays('2026-10-20', 14)).toBe('2026-11-03'); // spans CEST→CET (25 October)
    expect(addDays('2026-12-25', 10)).toBe('2027-01-04');
    expect(addDays('2027-03-01', -56)).toBe('2027-01-04');
  });
  it('computes day differences', () => {
    expect(diffDays('2026-12-02', '2026-12-09')).toBe(7);
    expect(diffDays('2026-12-09', '2026-12-02')).toBe(-7);
  });
  it('uses local calendar date', () => {
    expect(localIsoDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
  it('rejects invalid dates', () => {
    expect(() => addDays('2026-13-01', 1)).toThrow(RangeError);
  });
});

describe('reminder occurrences', () => {
  it('computes preset offsets and drops past occurrences', () => {
    const result = computeReminderOccurrences({ dueDate: '2026-12-20', daysBefore: [30, 14, 7, 3, 1], today: '2026-12-02' });
    expect(result.map((r) => r.date)).toEqual(['2026-12-06', '2026-12-13', '2026-12-17', '2026-12-19']);
    expect(result.every((r) => r.hour === 9)).toBe(true);
  });
  it('drops a reminder today if its time has passed', () => {
    const base = { dueDate: '2026-12-03', daysBefore: [1], today: '2026-12-02' };
    expect(computeReminderOccurrences({ ...base, nowMinutes: 8 * 60 })).toHaveLength(1);
    expect(computeReminderOccurrences({ ...base, nowMinutes: 10 * 60 })).toHaveLength(0);
  });
  it('deduplicates and ignores invalid offsets', () => {
    expect(computeReminderOccurrences({ dueDate: '2027-01-31', daysBefore: [7, 7, -1, 1.5], today: '2026-12-02' })).toHaveLength(1);
  });
  it('rejects invalid times', () => {
    expect(() => computeReminderOccurrences({ dueDate: '2027-01-31', daysBefore: [1], today: '2026-12-02', hour: 24 })).toThrow();
  });
});
