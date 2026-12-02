/**
 * Generates supabase/seed/01_content.sql from the bundled MVP content,
 * so the app and the database start from the same reviewed-or-pending content.
 *
 *   pnpm --filter @newhere/domain gen:seed
 *
 * Articles are seeded with their editorial status (pending_review). They become
 * visible to the public API only after approval via approve_article().
 */
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARTICLES, OFFICIAL_SOURCES } from '../src';

const here = dirname(fileURLToPath(import.meta.url));
const target = resolve(here, '../../../supabase/seed/01_content.sql');

const q = (value: string | null | undefined): string => (value == null ? 'null' : `'${value.replace(/'/g, "''")}'`);
const json = (value: unknown): string => `${q(JSON.stringify(value))}::jsonb`;
const arr = (values: string[]): string => `array[${values.map(q).join(', ')}]::text[]`;

const lines: string[] = [
  '-- GENERATED FILE – do not edit by hand. Source: packages/domain/src/content/*.ts',
  '-- Regenerate with: pnpm --filter @newhere/domain gen:seed',
  'begin;',
  '',
];

for (const s of OFFICIAL_SOURCES) {
  lines.push(
    `insert into public.official_sources (id, name, publisher, url, kind, last_checked_at) values (${q(s.id)}, ${json(s.name)}, ${q(s.publisher)}, ${q(s.url)}, ${q(s.kind)}, ${q(s.lastCheckedAt)}) on conflict (id) do update set name = excluded.name, publisher = excluded.publisher, url = excluded.url, kind = excluded.kind;`,
  );
}
lines.push('');

for (const a of ARTICLES) {
  const status = a.status === 'published' ? 'pending_review' : a.status; // publishing only via approve_article()
  lines.push(
    `insert into public.knowledge_articles (id, slug, kind, category, audiences, german_term, country, state, city, valid_from, valid_until, last_reviewed_at, next_review_at, version, status, legally_relevant, essential) values (${q(a.id)}, ${q(a.slug)}, ${q(a.kind)}, ${q(a.category)}, ${arr(a.audiences)}, ${q(a.germanTerm)}, 'DE', ${q(a.scope.states?.[0])}, ${q(a.scope.city)}, ${q(a.validFrom)}, ${q(a.validUntil)}, null, null, ${a.version}, ${q(status)}, ${a.legallyRelevant}, ${a.essential ?? false}) on conflict (id) do nothing;`,
  );
  for (const locale of ['en', 'de'] as const) {
    const body = {
      sections: a.sections.map((s) => ({ heading: s.heading[locale], body: s.body?.[locale], bullets: s.bullets?.map((b) => b[locale]) })),
      ...(a.guide
        ? {
            guide: Object.fromEntries(
              Object.entries(a.guide).map(([k, v]) => [
                k,
                typeof v === 'string' ? v : Array.isArray(v) ? v.map((x) => x[locale]) : v[locale],
              ]),
            ),
          }
        : {}),
    };
    lines.push(
      `insert into public.article_translations (article_id, locale, title, summary, body, machine_translated) values (${q(a.id)}, '${locale}', ${q(a.title[locale])}, ${q(a.summary[locale])}, ${json(body)}, false) on conflict (article_id, locale) do nothing;`,
    );
  }
  for (const sourceId of a.sourceIds) {
    lines.push(`insert into public.article_sources (article_id, source_id) values (${q(a.id)}, ${q(sourceId)}) on conflict do nothing;`);
  }
  lines.push('');
}
lines.push('commit;', '');

writeFileSync(target, lines.join('\n'));
console.log(`Wrote ${ARTICLES.length} articles and ${OFFICIAL_SOURCES.length} sources to ${target}`);
