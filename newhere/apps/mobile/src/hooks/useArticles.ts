import { ARTICLES, type Article, type ArticleSection, type AuthorityGuide, type LocalizedText } from '@newhere/domain';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

/**
 * Knowledge articles: bundled MVP content (works offline, no login) merged with
 * expert-approved ("published") articles from the backend, which take precedence.
 */
interface TranslationRow {
  locale: string;
  title: string;
  summary: string;
  body: { sections?: { heading: string; body?: string; bullets?: string[] }[]; guide?: Record<string, string | string[]> };
}
interface ArticleRow {
  id: string;
  slug: string;
  kind: Article['kind'];
  category: Article['category'];
  audiences: Article['audiences'];
  german_term: string | null;
  valid_from: string;
  valid_until: string | null;
  last_reviewed_at: string | null;
  next_review_at: string | null;
  version: number;
  status: Article['status'];
  legally_relevant: boolean;
  essential: boolean;
  article_translations: TranslationRow[];
  article_sources: { source_id: string }[];
}

const lt = (en: string | undefined, de: string | undefined): LocalizedText => ({ en: en ?? de ?? '', de: de ?? en ?? '' });

export function rowToArticle(row: ArticleRow): Article | null {
  const en = row.article_translations.find((t) => t.locale === 'en');
  const de = row.article_translations.find((t) => t.locale === 'de');
  if (!en || !de) return null;
  const sectionCount = Math.max(en.body.sections?.length ?? 0, de.body.sections?.length ?? 0);
  const sections: ArticleSection[] = Array.from({ length: sectionCount }, (_, i) => {
    const se = en.body.sections?.[i];
    const sd = de.body.sections?.[i];
    const bullets = (se?.bullets ?? sd?.bullets)?.map((_, j) => lt(se?.bullets?.[j], sd?.bullets?.[j]));
    return {
      heading: lt(se?.heading, sd?.heading),
      ...(se?.body || sd?.body ? { body: lt(se?.body, sd?.body) } : {}),
      ...(bullets ? { bullets } : {}),
    };
  });
  let guide: AuthorityGuide | undefined;
  if (en.body.guide && de.body.guide) {
    const g = (k: string) => lt(en.body.guide?.[k] as string, de.body.guide?.[k] as string);
    const gl = (k: string) => ((en.body.guide?.[k] as string[]) ?? []).map((v, i) => lt(v, (de.body.guide?.[k] as string[])?.[i]));
    guide = {
      authority: en.body.guide.authority as AuthorityGuide['authority'],
      whatItDoes: g('whatItDoes'),
      whenNeeded: g('whenNeeded'),
      documents: gl('documents'),
      howToPrepare: gl('howToPrepare'),
      findOffice: g('findOffice'),
      appointment: g('appointment'),
      questionsToAsk: gl('questionsToAsk'),
      mistakesToAvoid: gl('mistakesToAvoid'),
    };
  }
  return {
    id: row.id,
    slug: row.slug,
    kind: row.kind,
    category: row.category,
    audiences: row.audiences,
    title: lt(en.title, de.title),
    ...(row.german_term ? { germanTerm: row.german_term } : {}),
    summary: lt(en.summary, de.summary),
    sections,
    ...(guide ? { guide } : {}),
    sourceIds: row.article_sources.map((s) => s.source_id),
    scope: { country: 'DE' },
    validFrom: row.valid_from,
    ...(row.valid_until ? { validUntil: row.valid_until } : {}),
    lastReviewedAt: row.last_reviewed_at,
    nextReviewAt: row.next_review_at,
    version: row.version,
    status: row.status,
    editor: null,
    essential: row.essential,
    legallyRelevant: row.legally_relevant,
  };
}

async function fetchPublished(): Promise<Article[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('knowledge_articles')
    .select('*, article_translations(locale, title, summary, body), article_sources(source_id)')
    .eq('status', 'published');
  if (error) throw error;
  return ((data ?? []) as ArticleRow[]).map(rowToArticle).filter((a): a is Article => a !== null);
}

export function useArticles() {
  const query = useQuery({ queryKey: ['articles', 'published'], queryFn: fetchPublished, enabled: Boolean(supabase) });
  const remote = query.data ?? [];
  const byId = new Map<string, Article>(ARTICLES.map((a) => [a.id, a]));
  for (const article of remote) byId.set(article.id, article);
  return {
    articles: [...byId.values()],
    isFetching: query.isFetching,
    remoteError: query.isError,
    refetch: query.refetch,
    updatedAt: query.dataUpdatedAt,
  };
}
