'use client';
import { useEffect, useState } from 'react';
import { Card, PageTitle, StatusBadge } from '@/components/ui';
import { supabase } from '@/lib/supabase';

interface Feedback {
  id: number;
  message: string;
  context: string | null;
  app_version: string | null;
  status: string;
  created_at: string;
}
const STATUSES = ['new', 'in_progress', 'resolved', 'dismissed'];

/** Support view. Shows feedback text only – no user identifiers are displayed. */
export default function FeedbackPage() {
  const [rows, setRows] = useState<Feedback[]>([]);
  const load = () =>
    void supabase
      ?.from('user_feedback')
      .select('id, message, context, app_version, status, created_at')
      .order('created_at', { ascending: false })
      .limit(200)
      .then(({ data }) => setRows((data ?? []) as Feedback[]));
  useEffect(load, []);

  return (
    <>
      <PageTitle>User feedback</PageTitle>
      <div className="flex flex-col gap-3">
        {rows.length === 0 ? <p className="text-muted">No feedback.</p> : null}
        {rows.map((f) => (
          <Card key={f.id} className="flex flex-col gap-2">
            <div className="flex items-center gap-3 text-xs text-muted">
              <StatusBadge status={f.status} />
              <span>{new Date(f.created_at).toLocaleString()}</span>
              <span>
                {f.context} {f.app_version}
              </span>
            </div>
            <p className="whitespace-pre-wrap text-sm">{f.message}</p>
            <label className="text-sm">
              Status:{' '}
              <select
                className="rounded border border-line px-2 py-1"
                value={f.status}
                onChange={async (e) => {
                  await supabase?.from('user_feedback').update({ status: e.target.value }).eq('id', f.id);
                  load();
                }}
              >
                {STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          </Card>
        ))}
      </div>
    </>
  );
}
