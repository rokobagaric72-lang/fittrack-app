'use client';
import { useEffect, useState } from 'react';
import { Alert, Card, PageTitle } from '@/components/ui';
import { supabase } from '@/lib/supabase';

interface Flag {
  key: string;
  enabled: boolean;
  description: string;
  updated_at: string;
}

/** Super admins only (enforced by RLS). Every change is written to the audit log. */
export default function Flags() {
  const [flags, setFlags] = useState<Flag[]>([]);
  const [error, setError] = useState<string | null>(null);
  const load = () =>
    void supabase
      ?.from('feature_flags')
      .select('*')
      .order('key')
      .then(({ data }) => setFlags((data ?? []) as Flag[]));
  useEffect(load, []);

  const toggle = async (flag: Flag) => {
    const { error: err } = await supabase!.from('feature_flags').update({ enabled: !flag.enabled }).eq('key', flag.key).select();
    setError(err ? err.message : null);
    load();
  };

  return (
    <>
      <PageTitle>Feature flags</PageTitle>
      <Alert>Enable a feature only after its security, privacy and moderation requirements are met (see docs/ROADMAP.md).</Alert>
      {error ? (
        <div className="mt-3">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : null}
      <div className="mt-4 flex flex-col gap-3">
        {flags.map((f) => (
          <Card key={f.key} className="flex items-center justify-between gap-4">
            <div>
              <p className="font-mono text-sm font-semibold">{f.key}</p>
              <p className="text-sm text-muted">{f.description}</p>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" role="switch" aria-checked={f.enabled} checked={f.enabled} onChange={() => void toggle(f)} />
              {f.enabled ? 'On' : 'Off'}
            </label>
          </Card>
        ))}
      </div>
    </>
  );
}
