'use client';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Field, Input, PageTitle, StatusBadge, Textarea } from '@/components/ui';
import { useStaff } from '@/lib/session';
import { supabase } from '@/lib/supabase';

interface Translation {
  locale: string;
  title: string;
  summary: string;
  body: unknown;
  machine_translated: boolean;
}
interface Article {
  id: string;
  status: string;
  version: number;
  category: string;
  kind: string;
  german_term: string | null;
  last_edited_by: string | null;
  last_reviewed_at: string | null;
  next_review_at: string | null;
  legally_relevant: boolean;
}
interface Review {
  id: number;
  decision: string;
  comment: string | null;
  version: number;
  created_at: string;
}
interface Draft {
  title: string;
  summary: string;
  body: string;
  machine_translated: boolean;
}

const LOCALES = ['en', 'de'] as const;

export default function ArticleEditor() {
  const { id } = useParams<{ id: string }>();
  const { session, has } = useStaff();
  const [article, setArticle] = useState<Article | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [sources, setSources] = useState<string[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [comment, setComment] = useState('');
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const [a, t, s, r] = await Promise.all([
      supabase.from('knowledge_articles').select('*').eq('id', id).maybeSingle(),
      supabase.from('article_translations').select('*').eq('article_id', id),
      supabase.from('article_sources').select('source_id').eq('article_id', id),
      supabase.from('content_reviews').select('*').eq('article_id', id).order('created_at', { ascending: false }),
    ]);
    setArticle(a.data as Article | null);
    const next: Record<string, Draft> = {};
    for (const locale of LOCALES) {
      const tr = ((t.data ?? []) as Translation[]).find((x) => x.locale === locale);
      next[locale] = {
        title: tr?.title ?? '',
        summary: tr?.summary ?? '',
        body: JSON.stringify(tr?.body ?? { sections: [] }, null, 2),
        machine_translated: tr?.machine_translated ?? false,
      };
    }
    setDrafts(next);
    setSources(((s.data ?? []) as { source_id: string }[]).map((x) => x.source_id));
    setReviews((r.data ?? []) as Review[]);
  }, [id]);

  useEffect(() => void load(), [load]);

  const act = async (fn: () => PromiseLike<{ error: { message: string } | null }>, success: string) => {
    setMessage(null);
    const { error } = await fn();
    if (error) setMessage({ tone: 'error', text: error.message });
    else {
      setMessage({ tone: 'success', text: success });
      await load();
    }
  };

  const save = async () => {
    if (!supabase) return;
    for (const locale of LOCALES) {
      const d = drafts[locale]!;
      let body: unknown;
      try {
        body = JSON.parse(d.body);
        if (typeof body !== 'object' || body === null || Array.isArray(body)) throw new Error();
      } catch {
        setMessage({ tone: 'error', text: `Body (${locale}) must be a JSON object.` });
        return;
      }
      const { error } = await supabase
        .from('article_translations')
        .upsert({ article_id: id, locale, title: d.title, summary: d.summary, body, machine_translated: d.machine_translated });
      if (error) return setMessage({ tone: 'error', text: error.message });
    }
    setMessage({ tone: 'success', text: 'Saved. Published content returns to review automatically.' });
    await load();
  };

  if (!article) return <p className="text-muted">Loading…</p>;
  const ownChange = article.last_edited_by === session?.user.id;

  return (
    <>
      <PageTitle>{drafts.en?.title || article.id}</PageTitle>
      <div className="mb-6 flex flex-wrap items-center gap-3 text-sm">
        <StatusBadge status={article.status} />
        <span>v{article.version}</span>
        <span className="text-muted">
          {article.kind} · {article.category}
        </span>
        {article.german_term ? <span className="text-muted">German term: {article.german_term}</span> : null}
        <span className="text-muted">
          Last review: {article.last_reviewed_at ?? 'never'} · Next: {article.next_review_at ?? '–'}
        </span>
      </div>
      {message ? (
        <div className="mb-4">
          <Alert tone={message.tone}>{message.text}</Alert>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        {LOCALES.map((locale) => {
          const d = drafts[locale];
          if (!d) return null;
          const set = (patch: Partial<Draft>) => setDrafts({ ...drafts, [locale]: { ...d, ...patch } });
          return (
            <Card key={locale} className="flex flex-col gap-3">
              <h2 className="font-semibold">{locale === 'en' ? 'English' : 'Deutsch'}</h2>
              <Field label="Title">
                <Input value={d.title} onChange={(e) => set({ title: e.target.value })} disabled={!has('content_editor')} />
              </Field>
              <Field label="Summary">
                <Input value={d.summary} onChange={(e) => set({ summary: e.target.value })} disabled={!has('content_editor')} />
              </Field>
              <Field label="Body (JSON: sections / guide)" hint="Structure as in @newhere/domain Article.">
                <Textarea rows={14} value={d.body} onChange={(e) => set({ body: e.target.value })} disabled={!has('content_editor')} />
              </Field>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={d.machine_translated}
                  onChange={(e) => set({ machine_translated: e.target.checked })}
                  disabled={!has('content_editor')}
                />{' '}
                Machine-translated (shown to users)
              </label>
            </Card>
          );
        })}
      </div>

      <Card className="mt-4 flex flex-col gap-3">
        <h2 className="font-semibold">Official sources</h2>
        <p className="text-sm">{sources.length ? sources.join(', ') : 'No sources linked.'}</p>
        {article.legally_relevant && sources.length === 0 ? (
          <Alert tone="error">Legally relevant content needs at least one official source before approval.</Alert>
        ) : null}
      </Card>

      <Card className="mt-4 flex flex-col gap-3">
        <h2 className="font-semibold">Workflow</h2>
        <div className="flex flex-wrap gap-2">
          {has('content_editor') ? <Button onClick={() => void save()}>Save translations</Button> : null}
          {has('content_editor') && ['draft', 'needs_update'].includes(article.status) ? (
            <Button
              variant="secondary"
              onClick={() => void act(() => supabase!.rpc('submit_article_for_review', { p_article_id: id }), 'Submitted for review.')}
            >
              Submit for review
            </Button>
          ) : null}
        </div>
        {has('content_reviewer') && article.status === 'pending_review' ? (
          <div className="flex flex-col gap-2 border-t border-line pt-3">
            <Field label="Review comment">
              <Input value={comment} onChange={(e) => setComment(e.target.value)} />
            </Field>
            {ownChange ? <Alert>Four-eyes principle: you made the last change, so another reviewer must approve it.</Alert> : null}
            <div className="flex gap-2">
              <Button
                disabled={ownChange}
                onClick={() =>
                  void act(
                    () => supabase!.rpc('approve_article', { p_article_id: id, p_comment: comment || null }),
                    'Approved and published.',
                  )
                }
              >
                Approve & publish
              </Button>
              <Button
                variant="danger"
                disabled={!comment}
                onClick={() =>
                  void act(() => supabase!.rpc('request_article_changes', { p_article_id: id, p_comment: comment }), 'Changes requested.')
                }
              >
                Request changes
              </Button>
            </div>
          </div>
        ) : null}
      </Card>

      <Card className="mt-4">
        <h2 className="mb-2 font-semibold">Review history</h2>
        {reviews.length === 0 ? <p className="text-sm text-muted">No reviews yet.</p> : null}
        <ul className="flex flex-col gap-2 text-sm">
          {reviews.map((r) => (
            <li key={r.id}>
              <StatusBadge status={r.decision === 'approved' ? 'published' : 'needs_update'} /> v{r.version} ·{' '}
              {new Date(r.created_at).toLocaleString()} {r.comment ? `– ${r.comment}` : ''}
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
