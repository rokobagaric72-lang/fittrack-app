import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { Stats } from '../types/loyalty';
import { Alert, Panel, Spinner } from '../ui/ui';
import type { AdminCtx } from './AdminApp';

const TILES: { key: keyof Stats; label: string; hint: string }[] = [
  { key: 'customers', label: 'Registrierte Kunden', hint: 'Alle aktiven Karten' },
  { key: 'activeCustomers30d', label: 'Aktive Kunden', hint: 'Stempel in den letzten 30 Tagen' },
  { key: 'returningCustomers', label: 'Wiederkehrende Kunden', hint: 'Stempel an mindestens 2 Tagen' },
  { key: 'stampsIssued', label: 'Vergebene Stempel', hint: 'Gesamt, ohne Storno' },
  { key: 'rewardsRedeemed', label: 'Eingelöste Belohnungen', hint: 'Gratis-Bowls ausgegeben' },
  { key: 'rewardsOpen', label: 'Offene Belohnungen', hint: 'Bereit zum Einlösen' },
];

export function Overview({ ctx }: { ctx: AdminCtx }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void ctx.run(() => api<Stats>('/api/admin/stats', { staff: true })).then((r) => (r.ok ? setStats(r.value) : setError(r.message)));
  }, [ctx]);

  if (error) return <Alert>{error}</Alert>;
  if (!stats) return <Spinner />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[30px] font-bold text-plum-900">Übersicht</h1>
        <p className="mt-1 text-[14.5px] text-plum-700/70">
          Heute vergeben: <strong className="tabular-nums text-plum-900">{stats.stampsToday}</strong> {stats.stampsToday === 1 ? 'Stempel' : 'Stempel'}
          {stats.activePromotion ? ` · Aktive Aktion: ${stats.activePromotion.name} (×${stats.activePromotion.multiplier})` : ''}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {TILES.map((t) => (
          <Panel key={t.key} className="p-4 sm:p-5">
            <p className="text-[13px] font-medium text-plum-700/70">{t.label}</p>
            <p className={`mt-2 text-[32px] font-semibold leading-none tabular-nums tracking-[-0.02em] ${t.key === 'rewardsOpen' && stats.rewardsOpen > 0 ? 'text-champagne-500' : 'text-plum-900'}`}>{String(stats[t.key] ?? 0)}</p>
            <p className="mt-2 text-[12px] text-plum-700/55">{t.hint}</p>
          </Panel>
        ))}
      </div>
      {!ctx.walletEnabled && (
        <Alert tone="info">
          Apple Wallet ist noch nicht eingerichtet. Kunden nutzen die Web-Karte; der Wallet-Button bleibt deaktiviert. Was dafür fehlt, steht in <code>docs/PRODUKT.md</code>.
        </Alert>
      )}
    </div>
  );
}
