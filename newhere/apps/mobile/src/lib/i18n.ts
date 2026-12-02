import { createI18n, resolveLocale } from '@newhere/i18n';
import { getLocales } from 'expo-localization';

/** Single i18next instance for the app. The active language is driven by the app store. */
export const i18n = createI18n(resolveLocale(getLocales().map((l) => l.languageTag)));

export function deviceLocale() {
  return resolveLocale(getLocales().map((l) => l.languageTag));
}

/** BCP-47 tag for Intl formatting (dates, numbers). */
export function intlLocale(locale: string): string {
  // Latin digits for Arabic keep dates and deadlines consistent with official German documents.
  return { de: 'de-DE', ar: 'ar-u-nu-latn', uk: 'uk-UA' }[locale] ?? 'en-GB';
}
