import { compareIsoDates } from '../dates';
import type { ActiveLocale, IsoDate, LocalizedText, Locale } from '../types';
import type { Article } from './model';

/** Returns the text for `locale`, falling back to English, then German. */
export function localize(text: LocalizedText, locale: Locale): string {
  return text[locale as keyof LocalizedText] ?? text.en ?? text.de;
}

/**
 * "Residence registration (Anmeldung)" – keeps the German original visible so users
 * know which term to look for at the authority. In German the term is not repeated.
 */
export function withGermanTerm(text: LocalizedText, germanTerm: string | undefined, locale: Locale): string {
  const value = localize(text, locale);
  if (!germanTerm || locale === 'de' || value.includes(germanTerm)) return value;
  return `${value} (${germanTerm})`;
}

export function normalize(value: string): string {
  return value.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
}

function haystack(article: Article, locale: ActiveLocale): string {
  const parts = [
    localize(article.title, locale),
    localize(article.summary, locale),
    article.germanTerm ?? '',
    article.title.de,
    ...article.sections.flatMap((s) => [
      localize(s.heading, locale),
      s.body ? localize(s.body, locale) : '',
      ...(s.bullets ?? []).map((b) => localize(b, locale)),
    ]),
  ];
  if (article.guide) parts.push(localize(article.guide.whatItDoes, locale), localize(article.guide.whenNeeded, locale));
  return normalize(parts.join(' \n '));
}

/** Simple, deterministic full-text search: all query words must match; title hits rank first. */
export function searchArticles(articles: readonly Article[], query: string, locale: ActiveLocale): Article[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...articles];
  const scored = articles
    .map((article) => {
      const text = haystack(article, locale);
      if (!words.every((w) => text.includes(w))) return null;
      const title = normalize(`${localize(article.title, locale)} ${article.germanTerm ?? ''}`);
      const score = words.filter((w) => title.includes(w)).length;
      return { article, score };
    })
    .filter((x): x is { article: Article; score: number } => x !== null);
  return scored.sort((a, b) => b.score - a.score).map((x) => x.article);
}

export type TrustLevel = 'verified' | 'unreviewed' | 'outdated';

/**
 * How much the content can be trusted right now.
 * Only expert-reviewed, published, in-date content counts as "verified".
 */
export function trustLevel(
  article: Pick<Article, 'status' | 'lastReviewedAt' | 'nextReviewAt' | 'validUntil'>,
  today: IsoDate,
): TrustLevel {
  if (article.status === 'needs_update') return 'outdated';
  if (article.validUntil && compareIsoDates(article.validUntil, today) < 0) return 'outdated';
  if (article.nextReviewAt && compareIsoDates(article.nextReviewAt, today) < 0) return 'outdated';
  if (article.status !== 'published' || !article.lastReviewedAt) return 'unreviewed';
  return 'verified';
}
