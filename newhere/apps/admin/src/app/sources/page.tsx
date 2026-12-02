'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Button, Card, Field, Input, PageTitle } from '@/components/ui';
import { useStaff } from '@/lib/session';
import { supabase } from '@/lib/supabase';

interface Source {
  id: string;
  name: { en: string; de: string };
  publisher: string;
  url: string;
  kind: string;
  last_checked_at: string | null;
}

export default function Sources() {
  const { has } = useStaff();
  const [rows, setRows] = useState<Source[]>([]);
  const [form, setForm] = useState({ id: '', en: '', de: '', publisher: '', url: 'https://', kind: 'federal' });
  const [error, setError] = useState<string | null>(null);

  const load = () =>
    void supabase
      ?.from('official_sources')
      .select('*')
      .order('id')
      .then(({ data }) => setRows((data ?? []) as Source[]));
  useEffect(load, []);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const { error: err } = await supabase
      .from('official_sources')
      .insert({ id: form.id, name: { en: form.en, de: form.de }, publisher: form.publisher, url: form.url, kind: form.kind });
    setError(err ? err.message : null);
    if (!err) load();
  };

  const markChecked = async (id: string) => {
    await supabase
      ?.from('official_sources')
      .update({ last_checked_at: new Date().toISOString().slice(0, 10) })
      .eq('id', id);
    load();
  };

  return (
    <>
      <PageTitle>Official sources</PageTitle>
      <Card className="mb-6 overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">URL</th>
              <th className="p-3">Kind</th>
              <th className="p-3">Last checked</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id} className="border-b border-line last:border-0">
                <td className="p-3">
                  {s.name.en}
                  <div className="text-xs text-muted">{s.publisher}</div>
                </td>
                <td className="p-3">
                  <a className="text-brand underline" href={s.url} target="_blank" rel="noreferrer noopener">
                    {s.url}
                  </a>
                </td>
                <td className="p-3">{s.kind}</td>
                <td className="p-3">{s.last_checked_at ?? 'never'}</td>
                <td className="p-3">
                  {has('content_editor', 'content_reviewer') ? (
                    <Button variant="secondary" onClick={() => void markChecked(s.id)}>
                      Mark verified today
                    </Button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {has('content_editor') ? (
        <Card className="max-w-xl">
          <h2 className="mb-3 font-semibold">Add source</h2>
          <form onSubmit={add} className="grid gap-3">
            <Field label="ID">
              <Input required pattern="[a-z0-9_]{2,60}" value={form.id} onChange={(e) => setForm({ ...form, id: e.target.value })} />
            </Field>
            <Field label="Name (EN)">
              <Input required value={form.en} onChange={(e) => setForm({ ...form, en: e.target.value })} />
            </Field>
            <Field label="Name (DE)">
              <Input required value={form.de} onChange={(e) => setForm({ ...form, de: e.target.value })} />
            </Field>
            <Field label="Publisher">
              <Input required value={form.publisher} onChange={(e) => setForm({ ...form, publisher: e.target.value })} />
            </Field>
            <Field label="URL" hint="Must be an official https URL. No guessed deep links.">
              <Input
                required
                type="url"
                pattern="https://.*"
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
              />
            </Field>
            <Field label="Kind">
              <select
                className="min-h-10 rounded-lg border border-line px-3"
                value={form.kind}
                onChange={(e) => setForm({ ...form, kind: e.target.value })}
              >
                {['law', 'federal', 'state', 'municipal', 'university', 'nonprofit'].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </Field>
            {error ? <Alert tone="error">{error}</Alert> : null}
            <Button type="submit">Add source</Button>
          </form>
        </Card>
      ) : null}
    </>
  );
}
