import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { AuditEntry, Transaction } from '../types/loyalty';
import { Alert, formatDateTime, METHOD_LABEL, Panel, SectionTitle, Spinner } from '../ui/ui';
import type { AdminCtx } from './AdminApp';

const ACTIONS: Record<string, string> = {
  'auth.login': 'Anmeldung',
  'auth.login_failed': 'Fehlgeschlagene Anmeldung',
  'auth.logout': 'Abmeldung',
  'reward.redeem': 'Belohnung eingelöst',
  'stamp.void': 'Stempel storniert',
  'settings.update': 'Kampagne geändert',
  'user.create': 'Zugang angelegt',
  'user.update': 'Zugang geändert',
  'user.bootstrap_admin': 'Erster Admin angelegt',
  'user.password_reset': 'Passwort zurückgesetzt',
  'customer.export': 'Kundendaten exportiert',
  'customer.delete': 'Kunde gelöscht',
  'customer.revoke_qr': 'QR-Code gesperrt',
  'customer.self_export': 'Kunde hat Daten exportiert',
  'customer.self_delete': 'Kunde hat Karte gelöscht',
};

export function AuditLog({ ctx }: { ctx: AdminCtx }) {
  const [entries, setEntries] = useState<AuditEntry[] | null>(null);
  const [txs, setTxs] = useState<Transaction[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void ctx.run(() => api<{ entries: AuditEntry[] }>('/api/admin/audit?limit=200', { staff: true })).then((r) => (r.ok ? setEntries(r.value.entries) : setError(r.message)));
    void ctx.run(() => api<{ transactions: Transaction[] }>('/api/staff/transactions?all=1', { staff: true })).then((r) => r.ok && setTxs(r.value.transactions));
  }, [ctx]);

  if (error) return <Alert>{error}</Alert>;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section>
        <h1 className="mb-4 font-display text-[30px] font-bold text-plum-900">Protokoll</h1>
        <SectionTitle>Verwaltung &amp; Sicherheit</SectionTitle>
        <Panel className="max-h-[70vh] divide-y divide-plum-900/[0.06] overflow-y-auto">
          {!entries ? (
            <Spinner />
          ) : entries.length === 0 ? (
            <p className="p-4 text-[14px] text-plum-700/60">Noch keine Einträge.</p>
          ) : (
            entries.map((e) => (
              <div key={e.id} className="px-4 py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <p className={`text-[14.5px] font-semibold ${e.action === 'auth.login_failed' ? 'text-red-700' : 'text-plum-900'}`}>{ACTIONS[e.action] ?? e.action}</p>
                  <p className="shrink-0 text-[12.5px] text-plum-700/60">{formatDateTime(e.at)}</p>
                </div>
                <p className="mt-0.5 text-[13px] text-plum-700/70">
                  {e.actor}
                  {e.target ? ` → ${e.target}` : ''}
                  {e.details && e.action === 'settings.update' ? ` · ${Object.keys(e.details).join(', ')}` : ''}
                </p>
              </div>
            ))
          )}
        </Panel>
      </section>
      <section className="lg:pt-[52px]">
        <SectionTitle>Letzte Buchungen (alle Mitarbeitenden)</SectionTitle>
        <Panel className="max-h-[70vh] divide-y divide-plum-900/[0.06] overflow-y-auto">
          {!txs ? (
            <Spinner />
          ) : (
            txs.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 px-4 py-3 text-[14px]">
                <span className={t.voidedAt ? 'text-plum-700/40 line-through' : ''}>
                  {t.type === 'redeem' ? 'Belohnung eingelöst' : `+${t.amount} Stempel`} · Nr. {t.memberNumber}
                  <span className="block text-[12.5px] text-plum-700/60">{METHOD_LABEL[t.method] ?? t.method}</span>
                </span>
                <span className="shrink-0 text-right text-[12.5px] text-plum-700/60">
                  {formatDateTime(t.at)}
                  <span className="block">{t.actor}</span>
                </span>
              </div>
            ))
          )}
        </Panel>
      </section>
    </div>
  );
}
