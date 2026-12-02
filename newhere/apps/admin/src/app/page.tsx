'use client';
import { useEffect, useState } from 'react';
import { Card, PageTitle } from '@/components/ui';
import { useStaff } from '@/lib/session';
import { supabase } from '@/lib/supabase';

/** Aggregated, non-personal statistics only. */
export default function Dashboard() {
  const { has } = useStaff();
  const [articles, setArticles] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState<number | null>(null);
  const [reviewDue, setReviewDue] = useState<number | null>(null);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    void client
      .from('knowledge_articles')
      .select('status')
      .then(({ data }) => {
        const counts: Record<string, number> = {};
        for (const row of (data ?? []) as { status: string }[]) counts[row.status] = (counts[row.status] ?? 0) + 1;
        setArticles(counts);
      });
    const today = new Date().toISOString().slice(0, 10);
    void client
      .from('knowledge_articles')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'published')
      .lt('next_review_at', today)
      .then(({ count }) => setReviewDue(count ?? 0));
    if (has('support'))
      void client
        .from('user_feedback')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'new')
        .then(({ count }) => setFeedback(count ?? 0));
  }, [has]);

  const stat = (label: string, value: number | string | null) => (
    <Card>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-3xl font-bold">{value ?? '–'}</p>
    </Card>
  );

  return (
    <>
      <PageTitle>Dashboard</PageTitle>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {stat('Published articles', articles.published ?? 0)}
        {stat('Pending review', articles.pending_review ?? 0)}
        {stat('Drafts', articles.draft ?? 0)}
        {stat('Needs update', articles.needs_update ?? 0)}
        {stat('Review overdue', reviewDue)}
        {has('support') ? stat('New feedback', feedback) : null}
      </div>
    </>
  );
}
