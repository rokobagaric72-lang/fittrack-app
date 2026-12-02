import { localize, withGermanTerm, type LocalizedText } from '@newhere/domain';
import { formatIsoDate } from '@newhere/i18n';
import { useCallback } from 'react';
import { intlLocale } from '@/lib/i18n';
import { useAppStore } from '@/store/appStore';

/** Helpers to render domain content (LocalizedText) in the active language. */
export function useLocalized() {
  const locale = useAppStore((s) => s.locale);
  const l = useCallback((text: LocalizedText) => localize(text, locale), [locale]);
  const lg = useCallback((text: LocalizedText, germanTerm?: string) => withGermanTerm(text, germanTerm, locale), [locale]);
  const date = useCallback((iso: string, style: 'medium' | 'long' = 'medium') => formatIsoDate(iso, intlLocale(locale), style), [locale]);
  return { locale, l, lg, date };
}
