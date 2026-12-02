import { describe, expect, it } from 'vitest';
import { createI18n, de, en, formatCurrency, formatIsoDate, isRtl, resolveLocale } from '../src';

function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) => (typeof v === 'object' && v !== null ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`]));
}

describe('translations', () => {
  it('German has exactly the same keys as English', () => {
    expect(keys(de).sort()).toEqual(keys(en).sort());
  });
  it('no empty strings', () => {
    const values = (obj: object): string[] => Object.values(obj).flatMap((v) => (typeof v === 'object' ? values(v) : [v as string]));
    for (const v of [...values(en), ...values(de)]) expect(v.trim().length).toBeGreaterThan(0);
  });
  it('interpolation placeholders match between languages', () => {
    const placeholders = (s: string) => (s.match(/{{\w+}}/g) ?? []).sort();
    const flat = (obj: object, prefix = ''): Record<string, string> =>
      Object.fromEntries(
        Object.entries(obj).flatMap(([k, v]) =>
          typeof v === 'object' ? Object.entries(flat(v, `${prefix}${k}.`)) : [[`${prefix}${k}`, v as string]],
        ),
      );
    const fe = flat(en);
    const fd = flat(de);
    for (const key of Object.keys(fe)) expect(placeholders(fd[key]!), key).toEqual(placeholders(fe[key]!));
  });
});

describe('i18n runtime', () => {
  it('switches language and falls back to English', () => {
    const i18n = createI18n('de');
    expect(i18n.t('tabs.home')).toBe('Start');
    void i18n.changeLanguage('en');
    expect(i18n.t('tabs.home')).toBe('Home');
    void i18n.changeLanguage('fr');
    expect(i18n.t('tabs.home')).toBe('Home');
  });
  it('handles plurals', () => {
    const i18n = createI18n('en');
    expect(i18n.t('task.daysLeft', { count: 1 })).toBe('1 day left');
    expect(i18n.t('task.daysLeft', { count: 5 })).toBe('5 days left');
  });
  it('resolves device locales', () => {
    expect(resolveLocale(['de-DE', 'en-US'])).toBe('de');
    expect(resolveLocale(['fr-FR', 'en-GB'])).toBe('en');
    expect(resolveLocale(['tr-TR'])).toBe('en');
    expect(resolveLocale([null, undefined])).toBe('en');
  });
  it('detects RTL languages', () => {
    expect(isRtl('ar')).toBe(true);
    expect(isRtl('fa-IR')).toBe(true);
    expect(isRtl('de')).toBe(false);
  });
  it('formats dates and currency per locale without time-zone shifts', () => {
    expect(formatIsoDate('2026-10-15', 'de-DE')).toBe('15.10.2026');
    expect(formatIsoDate('2026-10-15', 'en-GB')).toBe('15 Oct 2026');
    expect(formatCurrency(1234.5, 'de-DE')).toMatch(/1\.234,50\s€/);
  });
});
