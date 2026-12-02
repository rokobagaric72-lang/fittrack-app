'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button, Card, PageTitle, StatusBadge } from '@/components/ui';
import { useStaff } from '@/lib/session';
import { supabase } from '@/lib/supabase';

interface Row {
  id: string;
  kind: string;
  category: string;
  status: string;
  version: number;
  updated_at: string;
  next_review_at: string | null;
  article_translations: { locale: string; title: string }[];
}
const FILTERS = ['all', 'draft', 'pending_review', 'published', 'needs_update', 'archived'] as const;

export default function Articles() {
  const { has } = useStaff();
  const [rows, setRows] = useState<Row[]>([]);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');

  useEffect(() => {
    if (!supabase) return;
    let q = supabase
      .from('knowledge_articles')
      .select('id, kind, category, status, version, updated_at, next_review_at, article_translations(locale, title)')
      .order('updated_at', { ascending: false });
    if (filter !== 'all') q = q.eq('status', filter);
    void q.then(({ data }) => setRows((data ?? []) as Row[]));
  }, [filter]);

  return (
    <>
      <PageTitle
        action={
          has('content_editor') ? (
            <Link href="/articles/new">
              <Button>New article</Button>
            </Link>
          ) : null
        }
      >
        Content
      </PageTitle>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <Button key={f} variant={filter === f ? 'primary' : 'secondary'} aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f.replace('_', ' ')}
          </Button>
        ))}
      </div>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              <th className="p-3">Title (EN)</th>
              <th className="p-3">Type</th>
              <th className="p-3">Category</th>
              <th className="p-3">Status</th>
              <th className="p-3">Version</th>
              <th className="p-3">Next review</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-line last:border-0">
                <td className="p-3">
                  <Link className="font-medium text-brand underline-offset-2 hover:underline" href={`/articles/${r.id}`}>
                    {r.article_translations.find((t) => t.locale === 'en')?.title ?? r.id}
                  </Link>
                </td>
                <td className="p-3">{r.kind === 'authority_guide' ? 'Authority guide' : 'Article'}</td>
                <td className="p-3">{r.category}</td>
                <td className="p-3">
                  <StatusBadge status={r.status} />
                </td>
                <td className="p-3">v{r.version}</td>
                <td className="p-3">{r.next_review_at ?? '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? <p className="p-4 text-muted">No articles.</p> : null}
      </Card>
    </>
  );
}
