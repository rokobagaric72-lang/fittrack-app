/**
 * Generates docs/content-review/CONTENT_REVIEW.md – a printable checklist for subject-matter
 * experts (e.g. migration counselling, legal) to review every task, deadline rule, guide and source.
 *
 *   pnpm --filter @newhere/domain gen:review
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARTICLES, HELP_CONTACTS, LETTER_TERMS, LOCAL_RESOURCES, OFFICIAL_SOURCES, TASK_CATALOG, type Condition } from '../src';

const here = dirname(fileURLToPath(import.meta.url));
const target = resolve(here, '../../../docs/content-review/CONTENT_REVIEW.md');

function describe(c: Condition): string {
  if ('always' in c) return 'everyone';
  if ('all' in c) return c.all.map(describe).join(' AND ');
  if ('any' in c) return `(${c.any.map(describe).join(' OR ')})`;
  if ('not' in c) return `NOT ${describe(c.not)}`;
  if ('goal' in c) return `goal = ${c.goal}`;
  if ('hasDate' in c) return `has date ${c.hasDate}`;
  return `${c.field} ∈ {${c.in.join(', ')}}${c.ifUnknown ? ` (unknown → ${c.ifUnknown})` : ''}`;
}

const box = '- [ ] correct  - [ ] needs change  — comments: ______________________';
const out: string[] = [
  '# NewHere – content review package',
  '',
  `Generated ${new Date().toISOString().slice(0, 10)} from \`packages/domain\`. Do not edit by hand – regenerate with \`pnpm --filter @newhere/domain gen:review\`.`,
  '',
  'Please check every item for **legal correctness, completeness, applicability rules and wording**.',
  'Mark the boxes and add comments. After review, the editor sets `lastReviewedAt` and the item can be published.',
  '',
  'Reviewer: ______________________  Organisation: ______________________  Date: __________',
  '',
  `## 1. Journey tasks (${TASK_CATALOG.length})`,
  '',
];
for (const task of TASK_CATALOG) {
  out.push(`### ${task.title.de} / ${task.title.en}  \`${task.id}\` v${task.version}`, '');
  out.push(`- **Phase:** ${task.phase} · **Priority:** ${task.priority} · **Authority:** ${task.authority ?? '–'}`);
  out.push(`- **Applies when:** ${describe(task.appliesWhen)}`);
  if (task.deadline)
    out.push(
      `- **Deadline:** ${task.deadline.kind} – ${task.deadline.offsetDays} days relative to \`${task.deadline.anchor}\` – ${task.deadline.basis.de}`,
    );
  if (task.dependsOn.length) out.push(`- **Depends on:** ${task.dependsOn.join(', ')}`);
  out.push(`- **Description (DE):** ${task.description.de}`);
  out.push(`- **Steps (DE):** ${task.steps.map((s) => s.de).join(' → ')}`);
  out.push(`- **Documents (DE):** ${task.requiredDocuments.map((d) => d.de).join('; ') || '–'}`);
  out.push(`- **Sources:** ${task.sourceIds.join(', ') || '–'}`);
  out.push('', box, '');
}
out.push(`## 2. Guides and articles (${ARTICLES.length})`, '');
for (const a of ARTICLES) {
  out.push(
    `### ${a.title.de} / ${a.title.en}  \`${a.id}\``,
    '',
    `- **Kind:** ${a.kind} · **Category:** ${a.category} · **Legally relevant:** ${a.legallyRelevant ? 'yes' : 'no'}`,
  );
  out.push(`- **Summary (DE):** ${a.summary.de}`);
  for (const s of a.sections) out.push(`- **${s.heading.de}:** ${s.body?.de ?? ''} ${(s.bullets ?? []).map((b) => `· ${b.de}`).join(' ')}`);
  if (a.guide)
    for (const [k, v] of Object.entries(a.guide))
      if (k !== 'authority') out.push(`- **${k}:** ${Array.isArray(v) ? v.map((x) => x.de).join(' · ') : (v as { de: string }).de}`);
  out.push(`- **Sources:** ${a.sourceIds.join(', ') || '–'}`, '', box, '');
}
out.push('## 3. Letter glossary', '');
for (const term of LETTER_TERMS) out.push(`- **${term.term}** – ${term.meaning.de}. ${term.hint.de}  ${box}`);
out.push('', '## 4. Help contacts', '');
for (const c of HELP_CONTACTS)
  out.push(`- **${c.name.de}** – ${c.phones.map((p) => p.number).join(', ') || 'online'} – source: ${c.sourceId}  ${box}`);
out.push('', '## 5. Local resources (pilot)', '');
for (const r of LOCAL_RESOURCES) out.push(`- **${r.city}: ${r.title.de}** – ${r.url} (${r.verification.de}, ${r.verifiedAt})  ${box}`);
out.push('', '## 6. Official sources', '');
for (const s of OFFICIAL_SOURCES) out.push(`- **${s.name.de}** – ${s.url} – last checked: ${s.lastCheckedAt ?? 'never'}  ${box}`);
out.push('');

mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, out.join('\n'));
console.log(`Wrote review package with ${TASK_CATALOG.length} tasks and ${ARTICLES.length} articles to ${target}`);
