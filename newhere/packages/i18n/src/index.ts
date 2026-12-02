import i18next, { type i18n } from 'i18next';
import { ar } from './locales/ar';
import { de } from './locales/de';
import { en, type TranslationResource } from './locales/en';
import { uk } from './locales/uk';

export { ar, de, en, uk, type TranslationResource };

export const SUPPORTED_LOCALES = ['en', 'de', 'ar', 'uk'] as const;
/** UI translations produced with machine assistance and pending native-speaker review. */
export const MACHINE_TRANSLATED_LOCALES: readonly SupportedLocale[] = ['ar', 'uk'];
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];
export const FALLBACK_LOCALE: SupportedLocale = 'en';

/** Locales written right-to-left. Prepared for Arabic, Persian and Urdu. */
export const RTL_LOCALES = ['ar', 'fa', 'ur'] as const;

export function isRtl(locale: string): boolean {
  return (RTL_LOCALES as readonly string[]).includes(locale.split('-')[0] ?? '');
}

/** Resolves a device locale list (e.g. ["de-DE", "en-US"]) to a supported locale. */
export function resolveLocale(candidates: readonly (string | null | undefined)[]): SupportedLocale {
  for (const candidate of candidates) {
    const base = candidate?.split(/[-_]/)[0]?.toLowerCase();
    if (base && (SUPPORTED_LOCALES as readonly string[]).includes(base)) return base as SupportedLocale;
  }
  return FALLBACK_LOCALE;
}

export const resources = { en: { translation: en }, de: { translation: de }, ar: { translation: ar }, uk: { translation: uk } } as const;

/** Creates an isolated i18next instance (one per app). */
export function createI18n(locale: SupportedLocale): i18n {
  const instance = i18next.createInstance();
  void instance.init({
    resources,
    lng: locale,
    fallbackLng: FALLBACK_LOCALE,
    interpolation: { escapeValue: false },
    returnNull: false,
    initAsync: false,
  });
  return instance;
}

/** Locale-aware formatting helpers (dates are calendar dates, shown in the user's locale). */
export function formatIsoDate(isoDate: string, locale: string, style: 'medium' | 'long' = 'medium'): string {
  const [y, m, d] = isoDate.split('-').map(Number) as [number, number, number];
  // Noon UTC avoids any time-zone shift when formatting a pure calendar date.
  const date = new Date(Date.UTC(y, m - 1, d, 12));
  return new Intl.DateTimeFormat(locale, { dateStyle: style, timeZone: 'UTC' }).format(date);
}

export function formatCurrency(amount: number, locale: string, currency = 'EUR'): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount);
}

export function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(locale).format(value);
}
