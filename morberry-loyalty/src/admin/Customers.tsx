import { Download, RotateCcw, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import type { CustomerDetail, LoyaltyCard } from '../types/loyalty';
import { Alert, Badge, Button, formatDateTime, METHOD_LABEL, Modal, Panel, SectionTitle, Spinner } from '../ui/ui';
import type { AdminCtx } from './AdminApp';

export function Customers({ ctx }: { ctx: AdminCtx }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<LoyaltyCard[] | null>(null);
  const [detail, setDetail] = useState<CustomerDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [typed, setTyped] = useState('');

  const search = useCallback(
    async (query: string) => {
      const r = await ctx.run(() => api<{ results: LoyaltyCard[] }>(`/api/staff/cards?q=${encodeURIComponent(query.replace(/\D/g, ''))}`, { staff: true }));
      if (r.ok) setResults(r.value.results);
      else setError(r.message);
    },
    [ctx],
  );

  useEffect(() => {
    void search('');
  }, [search]);

  const open = async (cardId: string) => {
    setNotice(null);
    const r = await ctx.run(() => api<CustomerDetail>(`/api/staff/cards/${cardId}`, { staff: true }));
    if (r.ok) setDetail(r.value);
    else setError(r.message);
  };

  const exportData = async () => {
    if (!detail) return;
    const r = await ctx.run(() => api<unknown>(`/api/admin/customers/${detail.card.cardId}/export`, { staff: true }));
    if (!r.ok) return setError(r.message);
    const url = URL.createObjectURL(new Blob([JSON.stringify(r.value, null, 2)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `morberry-kunde-${detail.card.cardId}.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const revoke = async () => {
    if (!detail) return;
    const r = await ctx.run(() => api(`/api/admin/customers/${detail.card.cardId}/revoke-qr`, { method: 'POST', staff: true }));
    if (!r.ok) return setError(r.message);
    setNotice('Alte QR-Codes sind ab sofort ungültig. Ein Wallet-Pass aktualisiert sich automatisch.');
    void open(detail.card.cardId);
  };

  const remove = async () => {
    if (!detail) return;
    const r = await ctx.run(() => api(`/api/admin/customers/${detail.card.cardId}`, { method: 'DELETE', staff: true }));
    setConfirmDelete(false);
    if (!r.ok) return setError(r.message);
    setDetail(null);
    setNotice('Kunde und alle zugehörigen Daten wurden gelöscht.');
    void search(q);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void search(q);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <div className="space-y-4">
        <h1 className="font-display text-[30px] font-bold text-plum-900">Kunden</h1>
        <form onSubmit={submit} className="flex gap-2">
          <input
            inputMode="numeric"
            placeholder="Mitgliedsnummer suchen"
            aria-label="Mitgliedsnummer suchen"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="h-12 min-w-0 flex-1 rounded-control border-0 bg-white px-3.5 text-[15px] tabular-nums shadow-[inset_0_0_0_1px_rgba(26,16,36,0.12)] outline-none focus:shadow-[inset_0_0_0_2px_#6c3b9b]"
          />
          <Button type="submit" variant="dark" size="lg" aria-label="Suchen">
            <Search className="h-5 w-5" aria-hidden />
          </Button>
        </form>
        {error && <Alert>{error}</Alert>}
        {notice && <Alert tone="success">{notice}</Alert>}
        <Panel className="overflow-hidden">
          {!results ? (
            <Spinner />
          ) : results.length === 0 ? (
            <p className="p-4 text-[14px] text-plum-700/60">Keine Kunden gefunden.</p>
          ) : (
            <table className="w-full text-left text-[14px]">
              <thead className="bg-plum-900/[0.03] text-[12px] uppercase tracking-[0.12em] text-plum-700/60">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Nr.</th>
                  <th className="px-4 py-2.5 font-semibold">Stempel</th>
                  <th className="hidden px-4 py-2.5 font-semibold sm:table-cell">Runde</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-plum-900/[0.06]">
                {results.map((c) => (
                  <tr key={c.cardId} className={`cursor-pointer hover:bg-mist-50 ${detail?.card.cardId === c.cardId ? 'bg-mist-100/70' : ''}`} onClick={() => open(c.cardId)}>
                    <td className="px-4 py-3 font-semibold tabular-nums">
                      <button type="button" className="text-left" onClick={() => open(c.cardId)}>
                        {c.memberNumber}
                      </button>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {c.stamps} / {c.totalStamps}
                    </td>
                    <td className="hidden px-4 py-3 tabular-nums sm:table-cell">{c.round}</td>
                    <td className="px-4 py-3">{c.rewardStatus === 'ready' ? <Badge tone="gold">Belohnung offen</Badge> : <Badge>Sammelt</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      </div>

      <div>
        {detail ? (
          <div className="space-y-4 lg:sticky lg:top-32">
            <Panel className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-plum-700/60">Mitglied</p>
                  <p className="mt-1 text-[24px] font-semibold tabular-nums">{detail.card.memberNumber}</p>
                  <p className="mt-1 text-[13px] text-plum-700/65">Seit {formatDateTime(detail.createdAt)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[30px] font-semibold leading-none tabular-nums">
                    {detail.card.stamps}
                    <span className="text-[17px] text-plum-700/50"> / {detail.card.totalStamps}</span>
                  </p>
                  <p className="mt-2 text-[13px] text-plum-700/65">Runde {detail.card.round}</p>
                </div>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-[13.5px]">
                <div className="rounded-control bg-plum-900/[0.03] p-3">
                  <dt className="text-plum-700/60">Belohnungen</dt>
                  <dd className="mt-0.5 font-semibold">{detail.rewards.filter((r) => r.redeemedAt).length} eingelöst{detail.card.rewardStatus === 'ready' ? ' · 1 offen' : ''}</dd>
                </div>
                <div className="rounded-control bg-plum-900/[0.03] p-3">
                  <dt className="text-plum-700/60">Apple Wallet</dt>
                  <dd className="mt-0.5 font-semibold">{!detail.wallet?.enabled ? 'nicht eingerichtet' : detail.wallet.passIssued ? `Pass aktiv · ${detail.wallet.registeredDevices} Gerät(e)` : 'kein Pass'}</dd>
                </div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" onClick={exportData}>
                  <Download className="h-4 w-4" aria-hidden /> Daten exportieren
                </Button>
                <Button size="sm" onClick={revoke}>
                  <RotateCcw className="h-4 w-4" aria-hidden /> QR-Code sperren
                </Button>
                <Button size="sm" variant="danger" onClick={() => setConfirmDelete(true)}>
                  <Trash2 className="h-4 w-4" aria-hidden /> Löschen
                </Button>
              </div>
            </Panel>

            <section>
              <SectionTitle>Stempel- und Belohnungshistorie</SectionTitle>
              <Panel className="max-h-[420px] divide-y divide-plum-900/[0.06] overflow-y-auto">
                {detail.transactions.length === 0 && <p className="p-4 text-[14px] text-plum-700/60">Noch keine Buchungen.</p>}
                {detail.transactions.map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[14px]">
                    <span className={t.voidedAt ? 'text-plum-700/40 line-through' : ''}>
                      {t.type === 'redeem' ? `Belohnung eingelöst · Runde ${t.round}` : t.type === 'void' ? 'Storno' : `+${t.amount} Stempel · ${METHOD_LABEL[t.method] ?? t.method}`}
                    </span>
                    <span className="shrink-0 text-[12.5px] text-plum-700/60">
                      {formatDateTime(t.at)} · {t.actor}
                    </span>
                  </div>
                ))}
              </Panel>
            </section>
          </div>
        ) : (
          <Panel className="p-6 text-[14.5px] text-plum-700/65">Wähle links einen Kunden aus, um Historie, Belohnungen und Wallet-Status zu sehen.</Panel>
        )}
      </div>

      <Modal
        open={confirmDelete}
        onClose={() => {
          setConfirmDelete(false);
          setTyped('');
        }}
        title="Kunden endgültig löschen?"
      >
        <p className="text-[14.5px] leading-relaxed text-plum-800/80">Karte, Stempel, Belohnungen und Wallet-Registrierungen werden unwiderruflich gelöscht. Zur Bestätigung die Mitgliedsnummer eingeben:</p>
        <input
          inputMode="numeric"
          aria-label="Mitgliedsnummer zur Bestätigung"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          className="mt-3 h-12 w-full rounded-control border-0 bg-white px-3.5 text-[16px] tabular-nums shadow-[inset_0_0_0_1px_rgba(26,16,36,0.12)] outline-none focus:shadow-[inset_0_0_0_2px_#b91c1c]"
        />
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button size="lg" onClick={() => setConfirmDelete(false)}>
            Abbrechen
          </Button>
          <Button variant="danger" size="lg" disabled={typed.replace(/\D/g, '') !== detail?.card.cardId} onClick={remove}>
            Löschen
          </Button>
        </div>
      </Modal>
    </div>
  );
}
