import { Check, ChevronLeft, Gift, LogOut, Minus, Plus, ScanLine, Search, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { progress } from '../../shared/messages.js';
import { AcaiBowl } from '../components/AcaiBowl';
import { BrandLogo } from '../components/BrandLogo';
import { api, ApiError, idempotencyKey } from '../lib/api';
import { errorMessage } from '../lib/errors';
import type { CustomerDetail, LoyaltyCard, Transaction } from '../types/loyalty';
import { Login } from '../ui/Login';
import { Alert, Badge, Button, METHOD_LABEL, Modal, Panel, SectionTitle, Spinner, timeAgo } from '../ui/ui';
import { useSession } from '../ui/useSession';
import { Scanner } from './Scanner';

type Feedback = { tone: 'success' | 'gold'; title: string; body: string } | null;

export default function StaffApp() {
  const session = useSession();
  if (session.state === 'loading') return <Spinner />;
  if (session.state === 'offline') return <div className="app-bg min-h-[100svh] p-6"><Alert>Keine Verbindung zum Server. Bitte prüfe das WLAN und lade die Seite neu.</Alert></div>;
  if (!session.user) return <Login title="Kasse" subtitle="Stempel vergeben und Belohnungen einlösen." onLogin={session.login} />;
  return <Register username={session.user.username} isAdmin={session.user.role === 'admin'} onLogout={session.logout} onExpired={session.expired} />;
}

function Register({ username, isAdmin, onLogout, onExpired }: { username: string; isAdmin: boolean; onLogout: () => void; onExpired: () => void }) {
  const [scanning, setScanning] = useState(false);
  const [detail, setDetail] = useState<CustomerDetail | null>(null);
  const [scanCode, setScanCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [lookup, setLookup] = useState('');
  const [results, setResults] = useState<LoyaltyCard[] | null>(null);
  const [recent, setRecent] = useState<Transaction[]>([]);
  const [voidWindow, setVoidWindow] = useState(10);

  const guard = useCallback(
    async <T,>(fn: () => Promise<T>): Promise<T | undefined> => {
      setError(null);
      setBusy(true);
      try {
        return await fn();
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) onExpired();
        else setError(errorMessage(err));
        return undefined;
      } finally {
        setBusy(false);
      }
    },
    [onExpired],
  );

  const loadRecent = useCallback(async () => {
    try {
      const r = await api<{ transactions: Transaction[]; voidWindowMinutes: number }>('/api/staff/transactions', { staff: true });
      setRecent(r.transactions);
      setVoidWindow(r.voidWindowMinutes);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onExpired();
    }
  }, [onExpired]);

  useEffect(() => {
    void loadRecent();
  }, [loadRecent]);

  const onScan = useCallback(
    async (code: string) => {
      setScanning(false);
      const d = await guard(() => api<CustomerDetail>('/api/staff/scan', { method: 'POST', body: { code }, staff: true }));
      if (d) {
        setDetail(d);
        setScanCode(code);
      }
    },
    [guard],
  );

  const openCard = async (cardId: string) => {
    const d = await guard(() => api<CustomerDetail>(`/api/staff/cards/${cardId}`, { staff: true }));
    if (d) {
      setDetail(d);
      setScanCode(null);
      setResults(null);
    }
  };

  const search = async (e: FormEvent) => {
    e.preventDefault();
    const digits = lookup.replace(/\D/g, '');
    if (digits.length === 8) return openCard(digits);
    const r = await guard(() => api<{ results: LoyaltyCard[] }>(`/api/staff/cards?q=${encodeURIComponent(digits)}`, { staff: true }));
    if (r) setResults(r.results);
  };

  const voidTx = async (id: string) => {
    const r = await guard(() => api<{ card: LoyaltyCard }>(`/api/staff/transactions/${id}/void`, { method: 'POST', staff: true }));
    if (r) {
      await loadRecent();
      if (detail && detail.card.cardId === r.card.cardId) void openCard(r.card.cardId);
    }
  };

  const reset = () => {
    setDetail(null);
    setScanCode(null);
    setError(null);
    setLookup('');
    setResults(null);
    void loadRecent();
  };

  return (
    <div className="app-bg min-h-[100svh]">
      <header className="sticky top-0 z-30 border-b border-plum-900/[0.06] bg-ivory/85 backdrop-blur-xl" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="mx-auto flex h-14 max-w-[560px] items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" />
            <span className="rounded-full bg-plum-900/[0.06] px-2 py-0.5 text-[12px] font-semibold text-plum-700">Kasse</span>
          </div>
          <div className="flex items-center gap-1">
            {isAdmin && (
              <a href="/admin" className="rounded-[10px] px-2.5 py-2 text-[13px] font-semibold text-plum-600 hover:bg-plum-900/5">
                Admin
              </a>
            )}
            <Button variant="ghost" size="sm" onClick={onLogout} aria-label={`${username} abmelden`}>
              <LogOut className="h-4 w-4" aria-hidden /> <span className="max-w-[90px] truncate">{username}</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[560px] space-y-5 px-4 pb-16 pt-5">
        {error && <Alert>{error}</Alert>}

        {detail ? (
          <CustomerView
            key={detail.card.cardId}
            detail={detail}
            scanCode={scanCode}
            onScanUsed={() => setScanCode(null)}
            onUpdated={(d) => {
              setDetail(d);
              void loadRecent();
            }}
            onDone={reset}
            onExpired={onExpired}
          />
        ) : (
          <>
            <Button variant="primary" size="xl" block onClick={() => setScanning(true)} className="h-20 text-[19px]">
              <ScanLine className="h-6 w-6" aria-hidden /> Karte scannen
            </Button>

            <Panel className="p-4">
              <form onSubmit={search} className="flex gap-2">
                <label className="sr-only" htmlFor="lookup">
                  Mitgliedsnummer
                </label>
                <input
                  id="lookup"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="Mitgliedsnummer, z. B. 1234 5678"
                  value={lookup}
                  onChange={(e) => setLookup(e.target.value)}
                  className="h-12 min-w-0 flex-1 rounded-control border-0 bg-white px-3.5 text-[16px] tabular-nums shadow-[inset_0_0_0_1px_rgba(26,16,36,0.12)] outline-none focus:shadow-[inset_0_0_0_2px_#6c3b9b]"
                />
                <Button type="submit" variant="dark" size="lg" loading={busy} aria-label="Suchen">
                  <Search className="h-5 w-5" aria-hidden />
                </Button>
              </form>
              {results && (
                <ul className="mt-3 divide-y divide-plum-900/[0.06]">
                  {results.length === 0 && <li className="py-3 text-[14px] text-plum-700/60">Keine Karte gefunden.</li>}
                  {results.map((c) => (
                    <li key={c.cardId}>
                      <button type="button" onClick={() => openCard(c.cardId)} className="flex min-h-[52px] w-full items-center justify-between gap-3 py-2 text-left">
                        <span className="text-[15px] font-semibold tabular-nums">Nr. {c.memberNumber}</span>
                        <span className="text-[14px] tabular-nums text-plum-700/70">
                          {c.stamps} / {c.totalStamps} {c.rewardStatus === 'ready' && <Badge tone="gold">Belohnung</Badge>}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <section>
              <SectionTitle>Deine letzten Buchungen</SectionTitle>
              <Panel className="divide-y divide-plum-900/[0.06]">
                {recent.length === 0 && <p className="p-4 text-[14px] text-plum-700/60">Noch keine Buchungen in dieser Schicht.</p>}
                {recent.slice(0, 12).map((t) => {
                  const canVoid = t.type === 'stamp' && !t.voidedAt && Date.now() - Date.parse(t.at) < voidWindow * 60_000 && t.cardExists;
                  return (
                    <div key={t.id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0">
                        <p className={`text-[14.5px] font-semibold tabular-nums ${t.voidedAt ? 'text-plum-700/40 line-through' : 'text-plum-900'}`}>
                          {t.type === 'redeem' ? 'Belohnung eingelöst' : `+${t.amount} ${t.amount === 1 ? 'Stempel' : 'Stempel'}`} · Nr. {t.memberNumber}
                        </p>
                        <p className="text-[12.5px] text-plum-700/60">
                          {timeAgo(t.at)} · {METHOD_LABEL[t.method] ?? t.method}
                          {t.voidedAt ? ' · storniert' : ''}
                        </p>
                      </div>
                      {canVoid && (
                        <Button variant="ghost" size="sm" onClick={() => voidTx(t.id)} disabled={busy}>
                          <Undo2 className="h-4 w-4" aria-hidden /> Storno
                        </Button>
                      )}
                    </div>
                  );
                })}
              </Panel>
              <p className="mt-2 px-1 text-[12px] text-plum-700/55">Versehentliche Stempel kannst du {voidWindow} Minuten lang selbst stornieren.</p>
            </section>
          </>
        )}
      </main>

      {scanning && <Scanner onResult={onScan} onClose={() => setScanning(false)} />}
    </div>
  );
}

/* ---------------- customer at the counter ---------------- */

function CustomerView({
  detail,
  scanCode,
  onScanUsed,
  onUpdated,
  onDone,
  onExpired,
}: {
  detail: CustomerDetail;
  scanCode: string | null;
  onScanUsed: () => void;
  onUpdated: (d: CustomerDetail) => void;
  onDone: () => void;
  onExpired: () => void;
}) {
  const { card } = detail;
  const p = progress(card.stamps, card.totalStamps);
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [duplicate, setDuplicate] = useState<number | null>(null);
  const [confirmRedeem, setConfirmRedeem] = useState(false);
  const key = useRef(idempotencyKey());

  const refresh = async () => onUpdated(await api<CustomerDetail>(`/api/staff/cards/${card.cardId}`, { staff: true }));

  const stamp = async (confirmDuplicate = false) => {
    setBusy(true);
    setError(null);
    setDuplicate(null);
    try {
      const res = await api<{ card: LoyaltyCard; unlocked: boolean; transaction: Transaction; promotion: { name: string } | null }>(`/api/staff/cards/${card.cardId}/stamps`, {
        method: 'POST',
        staff: true,
        body: { quantity, scanCode, idempotencyKey: key.current, confirmDuplicate },
      });
      key.current = idempotencyKey();
      onScanUsed();
      setQuantity(1);
      const next = progress(res.card.stamps, res.card.totalStamps);
      setFeedback(
        res.unlocked
          ? { tone: 'gold', title: 'Belohnung freigeschaltet!', body: `${next.stamps} / ${next.target} – die nächste Bowl geht aufs Haus.` }
          : { tone: 'success', title: `${res.transaction.amount === 1 ? 'Stempel' : `${res.transaction.amount} Stempel`} vergeben`, body: `Jetzt ${next.stamps} / ${next.target}${res.promotion ? ` · Aktion: ${res.promotion.name}` : ''}` },
      );
      try {
        navigator.vibrate?.(res.unlocked ? [30, 60, 30] : 25);
      } catch {
        /* unsupported */
      }
      await refresh();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return onExpired();
      if (err instanceof ApiError && err.code === 'possible_duplicate') setDuplicate(Number(err.data.secondsAgo) || 0);
      else {
        setError(errorMessage(err));
        if (err instanceof ApiError && ['qr_already_used', 'qr_expired'].includes(err.code)) onScanUsed();
      }
    } finally {
      setBusy(false);
    }
  };

  const redeem = async () => {
    setBusy(true);
    setError(null);
    setConfirmRedeem(false);
    try {
      await api(`/api/staff/cards/${card.cardId}/redeem`, { method: 'POST', staff: true, body: { idempotencyKey: key.current } });
      key.current = idempotencyKey();
      setFeedback({ tone: 'gold', title: 'Belohnung eingelöst', body: 'Gratis-Bowl ausgeben. Die neue Runde startet jetzt.' });
      await refresh();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return onExpired();
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <button type="button" onClick={onDone} className="-ml-1 inline-flex min-h-[44px] items-center gap-1 text-[14.5px] font-semibold text-plum-600">
        <ChevronLeft className="h-5 w-5" aria-hidden /> Nächster Kunde
      </button>

      {/* Card summary */}
      <div className={`relative overflow-hidden rounded-card p-5 text-white shadow-card ${p.complete ? 'ring-2 ring-champagne-300/70' : ''}`}>
        <div className="card-base absolute inset-0 -z-0" aria-hidden />
        <div className="relative">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[12px] font-medium uppercase tracking-[0.18em] text-mist-100/60">Mitglied</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums tracking-[0.04em]">{card.memberNumber}</p>
            </div>
            <div className="text-right">
              <p className="text-[12px] font-medium uppercase tracking-[0.18em] text-mist-100/60">Stempel</p>
              <p className="mt-1 text-[30px] font-semibold leading-none tabular-nums">
                {p.stamps}
                <span className="text-[17px] text-mist-100/55"> / {p.target}</span>
              </p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-10 gap-1.5" aria-hidden>
            {Array.from({ length: p.target }, (_, i) => (
              <span key={i} className={`relative aspect-square rounded-full ${i < p.stamps ? '' : `border bg-white/5 ${i === p.target - 1 ? 'border-champagne-300/80' : 'border-mist-50/25'}`}`}>
                {i < p.stamps && <AcaiBowl className="absolute inset-0 h-full w-full" rotate={i * 47} />}
              </span>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-[12.5px] text-mist-100/75">
            <span>Runde {card.round}</span>
            <span aria-hidden>·</span>
            <span>{card.rewardsRedeemed} eingelöst</span>
            <span aria-hidden>·</span>
            <span>{card.lastStampAt ? `Letzter Stempel ${timeAgo(card.lastStampAt)}` : 'Noch kein Stempel vom Team'}</span>
            {scanCode && (
              <>
                <span aria-hidden>·</span>
                <span className="text-emerald-300">QR geprüft</span>
              </>
            )}
          </div>
        </div>
      </div>

      {feedback && (
        <div className={`flex items-center gap-3 rounded-panel p-4 ring-1 ring-inset ${feedback.tone === 'gold' ? 'bg-champagne-100 ring-champagne-300/60' : 'bg-emerald-50 ring-emerald-700/15'}`} role="status">
          <span className={`flex h-11 w-11 shrink-0 animate-check-pop items-center justify-center rounded-full ${feedback.tone === 'gold' ? 'bg-champagne-400 text-plum-950' : 'bg-emerald-600 text-white'}`}>
            {feedback.tone === 'gold' ? <Gift className="h-5 w-5" aria-hidden /> : <Check className="h-6 w-6" aria-hidden />}
          </span>
          <div>
            <p className="text-[16px] font-semibold text-plum-900">{feedback.title}</p>
            <p className="text-[14px] text-plum-800/75">{feedback.body}</p>
          </div>
        </div>
      )}

      {error && <Alert>{error}</Alert>}

      {p.complete ? (
        <Button variant="gold" size="xl" block onClick={() => setConfirmRedeem(true)} loading={busy} className="h-20 text-[19px]">
          <Gift className="h-6 w-6" aria-hidden /> Gratis-Bowl einlösen
        </Button>
      ) : (
        <Panel className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-control bg-plum-900/[0.05] p-1" role="group" aria-label="Anzahl Bowls">
              <button type="button" className="flex h-12 w-12 items-center justify-center rounded-[11px] text-plum-800 disabled:opacity-30" onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={quantity <= 1} aria-label="Eine Bowl weniger">
                <Minus className="h-5 w-5" />
              </button>
              <span className="w-8 text-center text-[20px] font-semibold tabular-nums" aria-live="polite">
                {quantity}
              </span>
              <button type="button" className="flex h-12 w-12 items-center justify-center rounded-[11px] text-plum-800 disabled:opacity-30" onClick={() => setQuantity((q) => Math.min(p.remaining, 5, q + 1))} disabled={quantity >= Math.min(p.remaining, 5)} aria-label="Eine Bowl mehr">
                <Plus className="h-5 w-5" />
              </button>
            </div>
            <Button variant="primary" size="xl" className="flex-1" onClick={() => stamp()} loading={busy}>
              +{quantity} Stempel
            </Button>
          </div>
          <p className="mt-2.5 text-[12.5px] text-plum-700/60">Ein Stempel pro Bowl. Bei mehreren Bowls die Anzahl erhöhen.</p>
        </Panel>
      )}

      <section>
        <SectionTitle>Verlauf</SectionTitle>
        <Panel className="divide-y divide-plum-900/[0.06]">
          {detail.transactions.length === 0 && <p className="p-4 text-[14px] text-plum-700/60">Noch keine Buchungen.</p>}
          {detail.transactions.slice(0, 8).map((t) => (
            <div key={t.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[14px]">
              <span className={t.voidedAt ? 'text-plum-700/40 line-through' : 'text-plum-900'}>
                {t.type === 'redeem' ? `Belohnung eingelöst (Runde ${t.round})` : t.type === 'void' ? 'Storno' : t.method === 'welcome' ? `+${t.amount} Willkommensstempel` : `+${t.amount} Stempel`}
              </span>
              <span className="text-[12.5px] text-plum-700/60">
                {timeAgo(t.at)}{t.actor !== 'system' ? ` · ${t.actor}` : ''}
              </span>
            </div>
          ))}
        </Panel>
      </section>

      <Modal open={duplicate !== null} onClose={() => setDuplicate(null)} title="Schon gestempelt?">
        <p className="text-[15px] leading-relaxed text-plum-800/80">Diese Karte hat vor {duplicate} Sekunden bereits einen Stempel bekommen. Hat der Gast wirklich noch eine Bowl gekauft?</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button size="lg" onClick={() => setDuplicate(null)}>
            Abbrechen
          </Button>
          <Button variant="primary" size="lg" onClick={() => stamp(true)} loading={busy}>
            Ja, stempeln
          </Button>
        </div>
      </Modal>

      <Modal open={confirmRedeem} onClose={() => setConfirmRedeem(false)} title="Gratis-Bowl einlösen?">
        <p className="text-[15px] leading-relaxed text-plum-800/80">
          {card.reward.title} – die Belohnung wird jetzt einmalig eingelöst und die Karte startet eine neue Runde.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button size="lg" onClick={() => setConfirmRedeem(false)}>
            Abbrechen
          </Button>
          <Button variant="gold" size="lg" onClick={redeem} loading={busy}>
            Einlösen
          </Button>
        </div>
      </Modal>
    </div>
  );
}
