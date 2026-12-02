import { describe, expect, it } from 'vitest';
import { ar, createI18n, de, en, formatCurrency, formatIsoDate, isRtl, resolveLocale, uk } from '../src';

const PLURAL = /_(zero|one|two|few|many|other)$/;

function flat(obj: object, prefix = ''): Record<string, string> {
  return Object.fromEntries(
    Object.entries(obj).flatMap(([k, v]) =>
      typeof v === 'object' && v !== null ? Object.entries(flat(v, `${prefix}${k}.`)) : [[`${prefix}${k}`, v as string]],
    ),
  );
}
const baseKeys = (obj: object) => [...new Set(Object.keys(flat(obj)).map((k) => k.replace(PLURAL, '')))].sort();
const placeholders = (s: string) => (s.match(/{{\w+}}/g) ?? []).filter((p) => p !== '{{count}}').sort();

describe.each([
  ['de', de],
  ['ar', ar],
  ['uk', uk],
])('%s translation', (_name, locale) => {
  it('has exactly the same keys as English (plural forms may differ)', () => {
    expect(baseKeys(locale)).toEqual(baseKeys(en));
  });
  it('has no empty strings', () => {
    for (const v of Object.values(flat(locale))) expect(v.trim().length).toBeGreaterThan(0);
  });
  it('keeps interpolation placeholders', () => {
    const fe = flat(en);
    const fl = flat(locale);
    for (const key of Object.keys(fe)) {
      if (!(key in fl)) continue;
      expect(placeholders(fl[key]!), key).toEqual(placeholders(fe[key]!));
    }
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
  it('handles plurals in English, Arabic and Ukrainian', () => {
    const i18n = createI18n('en');
    expect(i18n.t('task.daysLeft', { count: 1 })).toBe('1 day left');
    expect(i18n.t('task.daysLeft', { count: 5 })).toBe('5 days left');
    void i18n.changeLanguage('ar');
    expect(i18n.t('task.daysLeft', { count: 2 })).toBe('بقي يومان');
    expect(i18n.t('task.daysLeft', { count: 5 })).toBe('بقيت 5 أيام');
    void i18n.changeLanguage('uk');
    expect(i18n.t('task.daysLeft', { count: 3 })).toBe('Залишилося 3 дні');
    expect(i18n.t('task.daysLeft', { count: 5 })).toBe('Залишилося 5 днів');
    expect(i18n.t('task.daysLeft', { count: 21 })).toBe('Залишився 21 день');
  });
  it('resolves device locales', () => {
    expect(resolveLocale(['de-DE', 'en-US'])).toBe('de');
    expect(resolveLocale(['fr-FR', 'en-GB'])).toBe('en');
    expect(resolveLocale(['ar-SY'])).toBe('ar');
    expect(resolveLocale(['uk-UA'])).toBe('uk');
    expect(resolveLocale(['tr-TR'])).toBe('en');
    expect(resolveLocale([null, undefined])).toBe('en');
  });
  it('detects RTL languages', () => {
    expect(isRtl('ar')).toBe(true);
    expect(isRtl('fa-IR')).toBe(true);
    expect(isRtl('uk')).toBe(false);
  });
  it('formats dates and currency per locale without time-zone shifts', () => {
    expect(formatIsoDate('2026-10-15', 'de-DE')).toBe('15.10.2026');
    expect(formatIsoDate('2026-10-15', 'en-GB')).toBe('15 Oct 2026');
    expect(formatCurrency(1234.5, 'de-DE')).toMatch(/1\.234,50\s€/);
  });
});
