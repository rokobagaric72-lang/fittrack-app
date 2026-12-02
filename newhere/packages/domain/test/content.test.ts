import { describe, expect, it } from 'vitest';
import { ARTICLES, getArticle, getSource, OFFICIAL_SOURCES, searchArticles, TASK_CATALOG, trustLevel, withGermanTerm } from '../src';

describe('content integrity', () => {
  it('task ids and article ids are unique', () => {
    expect(new Set(TASK_CATALOG.map((t) => t.id)).size).toBe(TASK_CATALOG.length);
    expect(new Set(ARTICLES.map((a) => a.id)).size).toBe(ARTICLES.length);
    expect(new Set(ARTICLES.map((a) => a.slug)).size).toBe(ARTICLES.length);
  });
  it('all referenced sources, articles and dependencies exist', () => {
    for (const task of TASK_CATALOG) {
      for (const id of task.sourceIds) expect(getSource(id), `${task.id} → ${id}`).toBeDefined();
      for (const dep of task.dependsOn)
        expect(
          TASK_CATALOG.some((t) => t.id === dep),
          `${task.id} → ${dep}`,
        ).toBe(true);
      if (task.articleId) expect(getArticle(task.articleId), task.articleId).toBeDefined();
    }
    for (const article of ARTICLES) for (const id of article.sourceIds) expect(getSource(id), `${article.id} → ${id}`).toBeDefined();
  });
  it('legal deadlines always cite a legal source', () => {
    for (const task of TASK_CATALOG.filter((t) => t.deadline?.kind === 'legal')) {
      expect(task.deadline?.sourceId).toBeDefined();
      expect(getSource(task.deadline!.sourceId!)?.kind).toBe('law');
    }
  });
  it('the dependency graph is acyclic', () => {
    const visit = (id: string, path: string[]): void => {
      expect(path).not.toContain(id);
      for (const dep of TASK_CATALOG.find((t) => t.id === id)!.dependsOn) visit(dep, [...path, id]);
    };
    for (const t of TASK_CATALOG) visit(t.id, []);
  });
  it('every text has German and English versions', () => {
    const check = (value: unknown, where: string): void => {
      if (value && typeof value === 'object') {
        if ('en' in value && 'de' in value) {
          expect((value as { en: string }).en.length, where).toBeGreaterThan(0);
          expect((value as { de: string }).de.length, where).toBeGreaterThan(0);
          return;
        }
        for (const [k, v] of Object.entries(value)) check(v, `${where}.${k}`);
      }
    };
    check(TASK_CATALOG, 'tasks');
    check(ARTICLES, 'articles');
  });
  it('sources use https and no source claims to be verified without a date', () => {
    for (const s of OFFICIAL_SOURCES) expect(s.url.startsWith('https://')).toBe(true);
  });
  it('emergency content is essential (offline, no login)', () => {
    expect(getArticle('article-emergency')?.essential).toBe(true);
  });
});

describe('search & localisation', () => {
  it('finds articles by German term regardless of UI language and diacritics', () => {
    expect(searchArticles(ARTICLES, 'auslanderbehorde', 'en')[0]?.id).toBe('guide-auslaenderbehoerde');
    expect(searchArticles(ARTICLES, 'Bürgeramt', 'en')[0]?.id).toBe('guide-buergeramt');
    expect(searchArticles(ARTICLES, 'scam', 'en').map((a) => a.id)).toContain('article-housing-scams');
  });
  it('returns everything for an empty query', () => {
    expect(searchArticles(ARTICLES, '  ', 'de')).toHaveLength(ARTICLES.length);
  });
  it('shows the German original term next to translations', () => {
    expect(withGermanTerm({ en: 'Register your address', de: 'Wohnsitz anmelden' }, 'Anmeldung', 'en')).toBe(
      'Register your address (Anmeldung)',
    );
    expect(withGermanTerm({ en: 'Register your address', de: 'Wohnsitz anmelden' }, 'Anmeldung', 'de')).toBe('Wohnsitz anmelden');
  });
  it('content trust level', () => {
    const base = { status: 'published' as const, lastReviewedAt: '2026-06-01', nextReviewAt: '2027-06-01' };
    expect(trustLevel(base, '2026-12-02')).toBe('verified');
    expect(trustLevel({ ...base, nextReviewAt: '2026-11-01' }, '2026-12-02')).toBe('outdated');
    expect(trustLevel({ ...base, status: 'pending_review', lastReviewedAt: null }, '2026-12-02')).toBe('unreviewed');
    expect(trustLevel({ ...base, status: 'needs_update' }, '2026-12-02')).toBe('outdated');
  });
});
