import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import type { User } from '../types/loyalty';
import { Alert, Badge, Button, Field, formatDateTime, Modal, Panel, SectionTitle, Spinner } from '../ui/ui';
import type { AdminCtx } from './AdminApp';

export function Team({ ctx }: { ctx: AdminCtx }) {
  const [users, setUsers] = useState<User[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [role, setRole] = useState<'staff' | 'admin'>('staff');
  const [secret, setSecret] = useState<{ username: string; password: string } | null>(null);

  const load = useCallback(async () => {
    const r = await ctx.run(() => api<{ users: User[] }>('/api/admin/users', { staff: true }));
    if (r.ok) setUsers(r.value.users);
    else setError(r.message);
  }, [ctx]);

  useEffect(() => {
    void load();
  }, [load]);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const r = await ctx.run(() => api<{ user: User; password: string }>('/api/admin/users', { method: 'POST', staff: true, body: { username: name.trim().toLowerCase(), role } }));
    if (!r.ok) return setError(r.message);
    setSecret({ username: r.value.user.username, password: r.value.password });
    setName('');
    void load();
  };

  const update = async (u: User, body: Record<string, unknown>) => {
    setError(null);
    const r = await ctx.run(() => api<{ user: User; password?: string }>(`/api/admin/users/${u.username}`, { method: 'PATCH', staff: true, body }));
    if (!r.ok) return setError(r.message);
    if (r.value.password) setSecret({ username: u.username, password: r.value.password });
    void load();
  };

  return (
    <div className="mx-auto max-w-[760px] space-y-6">
      <div>
        <h1 className="font-display text-[30px] font-bold text-plum-900">Team</h1>
        <p className="mt-1 text-[14.5px] text-plum-700/70">Jede Person bekommt einen eigenen Zugang. So ist jede Buchung nachvollziehbar.</p>
      </div>
      {error && <Alert>{error}</Alert>}

      <section>
        <SectionTitle>Neuer Zugang</SectionTitle>
        <Panel className="p-5">
          <form onSubmit={create} className="grid gap-4 sm:grid-cols-[1fr_180px_auto] sm:items-end">
            <Field label="Benutzername" placeholder="z. B. lena" autoCapitalize="none" value={name} onChange={(e) => setName(e.target.value)} required />
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium text-plum-800">Rolle</span>
              <select value={role} onChange={(e) => setRole(e.target.value as 'staff' | 'admin')} className="h-12 w-full rounded-control border-0 bg-white px-3 text-[15px] shadow-[inset_0_0_0_1px_rgba(26,16,36,0.12)]">
                <option value="staff">Team (Kasse)</option>
                <option value="admin">Admin</option>
              </select>
            </label>
            <Button type="submit" variant="dark" size="lg">
              Anlegen
            </Button>
          </form>
          <p className="mt-3 text-[12.5px] text-plum-700/60">Das Passwort wird automatisch erzeugt und nur einmal angezeigt.</p>
        </Panel>
      </section>

      <section>
        <SectionTitle>Zugänge</SectionTitle>
        <Panel className="divide-y divide-plum-900/[0.06]">
          {!users ? (
            <Spinner />
          ) : (
            users.map((u) => (
              <div key={u.username} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-[15px] font-semibold">
                    {u.username} {u.role === 'admin' ? <Badge tone="plum">Admin</Badge> : <Badge>Team</Badge>} {!u.active && <Badge tone="red">gesperrt</Badge>}
                    {u.username === ctx.username && <span className="text-[12px] font-medium text-plum-700/55">(du)</span>}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-plum-700/60">Letzte Anmeldung: {formatDateTime(u.lastLoginAt)}</p>
                </div>
                {u.username !== ctx.username && (
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => update(u, { resetPassword: true })}>
                      Neues Passwort
                    </Button>
                    <Button size="sm" onClick={() => update(u, { role: u.role === 'admin' ? 'staff' : 'admin' })}>
                      {u.role === 'admin' ? 'Zu Team' : 'Zu Admin'}
                    </Button>
                    <Button size="sm" variant={u.active ? 'danger' : 'secondary'} onClick={() => update(u, { active: !u.active })}>
                      {u.active ? 'Sperren' : 'Entsperren'}
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </Panel>
      </section>

      <Modal open={!!secret} onClose={() => setSecret(null)} title="Zugangsdaten">
        <p className="text-[14.5px] leading-relaxed text-plum-800/80">Gib diese Daten persönlich weiter. Das Passwort wird nicht noch einmal angezeigt.</p>
        <div className="mt-4 rounded-control bg-white p-4 ring-1 ring-plum-900/10">
          <p className="text-[13px] text-plum-700/60">Benutzername</p>
          <p className="text-[17px] font-semibold">{secret?.username}</p>
          <p className="mt-3 text-[13px] text-plum-700/60">Passwort</p>
          <p className="select-all font-mono text-[17px] font-semibold tracking-wide">{secret?.password}</p>
        </div>
        <Button variant="dark" size="lg" block className="mt-5" onClick={() => setSecret(null)}>
          Notiert
        </Button>
      </Modal>
    </div>
  );
}
