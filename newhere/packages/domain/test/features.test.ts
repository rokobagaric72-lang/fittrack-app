import { describe, expect, it } from 'vitest';
import {
  buildIcs,
  earliestPermitExpiry,
  escapeIcsText,
  expiryStatus,
  foldIcsLine,
  getSource,
  getTaskTemplate,
  HELP_CONTACTS,
  isPilotCity,
  LETTER_TERMS,
  LOCAL_RESOURCES,
  localResourcesFor,
  phraseTranslation,
  PHRASES,
  telUri,
} from '../src';

describe('iCalendar export', () => {
  const ics = buildIcs(
    [
      {
        uid: 'r1@newhere',
        title: 'Anmeldung, Bürgeramt; Termin',
        date: '2026-12-15',
        description: 'Line 1\nLine 2',
        alarmsDaysBefore: [7, 1, 1],
      },
    ],
    new Date('2026-12-02T10:00:00Z'),
  );
  it('produces a valid all-day VEVENT with CRLF line endings', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true);
    expect(ics).toContain('DTSTART;VALUE=DATE:20261215');
    expect(ics).toContain('DTEND;VALUE=DATE:20261216');
    expect(ics).toContain('DTSTAMP:20261202T100000Z');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });
  it('escapes text and deduplicates alarms', () => {
    expect(ics).toContain('SUMMARY:Anmeldung\\, Bürgeramt\\; Termin');
    expect(ics).toContain('DESCRIPTION:Line 1\\nLine 2');
    expect(ics.match(/TRIGGER:-P1D/g)).toHaveLength(1);
    expect(ics).toContain('TRIGGER:-P7D');
    expect(escapeIcsText('a\\b')).toBe('a\\\\b');
  });
  it('folds long lines at 75 octets', () => {
    const folded = foldIcsLine(`SUMMARY:${'ä'.repeat(80)}`);
    for (const line of folded.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(
      folded
        .split('\r\n')
        .slice(1)
        .every((l) => l.startsWith(' ')),
    ).toBe(true);
  });
  it('handles year boundaries', () => {
    expect(buildIcs([{ uid: 'x', title: 'x', date: '2026-12-31' }], new Date())).toContain('DTEND;VALUE=DATE:20270101');
  });
});

describe('personal documents', () => {
  it('classifies expiry with type-specific lead time', () => {
    expect(expiryStatus({ type: 'passport', expiryDate: '2027-04-01' }, '2026-12-02')).toBe('expiring_soon');
    expect(expiryStatus({ type: 'health_insurance_card', expiryDate: '2027-04-01' }, '2026-12-02')).toBe('valid');
    expect(expiryStatus({ type: 'visa', expiryDate: '2026-11-30' }, '2026-12-02')).toBe('expired');
    expect(expiryStatus({ type: 'other' }, '2026-12-02')).toBe('no_expiry');
  });
  it('finds the earliest visa / residence permit expiry', () => {
    expect(
      earliestPermitExpiry([
        { type: 'passport', expiryDate: '2026-12-10' },
        { type: 'residence_permit', expiryDate: '2027-05-01' },
        { type: 'visa', expiryDate: '2027-02-01' },
      ]),
    ).toBe('2027-02-01');
    expect(earliestPermitExpiry([{ type: 'passport', expiryDate: '2026-12-10' }])).toBeUndefined();
  });
});

describe('local pilot resources', () => {
  it('matches Darmstadt case- and accent-insensitively only', () => {
    expect(isPilotCity(' darmstadt ')).toBe(true);
    expect(isPilotCity('Frankfurt')).toBe(false);
    expect(localResourcesFor('Berlin')).toHaveLength(0);
    expect(localResourcesFor('Darmstadt', 'register_address').map((r) => r.id)).toEqual(['da-appointment-registration']);
  });
  it('every resource uses https, a verification note and existing tasks', () => {
    for (const r of LOCAL_RESOURCES) {
      expect(r.url.startsWith('https://')).toBe(true);
      expect(r.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const id of r.taskIds) expect(getTaskTemplate(id), `${r.id} → ${id}`).toBeDefined();
    }
  });
});

describe('help, letters and phrases', () => {
  it('help contacts reference verified sources and have dialable numbers', () => {
    for (const c of HELP_CONTACTS) {
      expect(getSource(c.sourceId)?.lastCheckedAt).not.toBeNull();
      for (const ph of c.phones) expect(telUri(ph.number)).toMatch(/^tel:\d{5,}$/);
    }
  });
  it('letter terms have both languages', () => {
    for (const term of LETTER_TERMS) expect(term.meaning.en && term.meaning.de && term.hint.en && term.hint.de).toBeTruthy();
  });
  it('phrases have unique ids and translations in all UI languages', () => {
    expect(new Set(PHRASES.map((p) => p.id)).size).toBe(PHRASES.length);
    for (const ph of PHRASES) for (const v of Object.values(ph.translation)) expect(v.length).toBeGreaterThan(0);
    expect(phraseTranslation(PHRASES[0]!, 'de')).toBeNull();
    expect(phraseTranslation(PHRASES[0]!, 'uk')).toBe(PHRASES[0]!.translation.uk);
    expect(phraseTranslation(PHRASES[0]!, 'fr')).toBe(PHRASES[0]!.translation.en);
  });
});
