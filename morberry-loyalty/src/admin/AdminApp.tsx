import { LogOut, ScanLine } from 'lucide-react';
import { useCallback, useState } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import { ApiError } from '../lib/api';
import { errorMessage } from '../lib/errors';
import { Login } from '../ui/Login';
import { Alert, Spinner } from '../ui/ui';
import { useSession } from '../ui/useSession';
import { AuditLog } from './AuditLog';
import { Campaign } from './Campaign';
import { Customers } from './Customers';
import { Overview } from './Overview';
import { Team } from './Team';

const TABS = [
  { id: 'overview', label: 'Übersicht' },
  { id: 'customers', label: 'Kunden' },
  { id: 'campaign', label: 'Kampagne' },
  { id: 'team', label: 'Team' },
  { id: 'audit', label: 'Protokoll' },
] as const;
type Tab = (typeof TABS)[number]['id'];

export interface AdminCtx {
  /** Wraps a request: 401 → back to login, other errors → returned as message. */
  run: <T>(fn: () => Promise<T>) => Promise<{ ok: true; value: T } | { ok: false; message: string }>;
  username: string;
  walletEnabled: boolean;
}

export default function AdminApp() {
  const session = useSession();
  const [tab, setTab] = useState<Tab>(() => (TABS.some((t) => `#${t.id}` === location.hash) ? (location.hash.slice(1) as Tab) : 'overview'));

  const run = useCallback<AdminCtx['run']>(
    async (fn) => {
      try {
        return { ok: true, value: await fn() };
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) session.expired();
        return { ok: false, message: errorMessage(err) };
      }
    },
    [session],
  );

  if (session.state === 'loading') return <Spinner />;
  if (session.state === 'offline') return <div className="app-bg min-h-[100svh] p-6"><Alert>Keine Verbindung zum Server.</Alert></div>;
  if (!session.user) return <Login title="Verwaltung" subtitle="Kampagnen, Kunden und Team verwalten." onLogin={session.login} />;
  if (session.user.role !== 'admin') {
    return (
      <div className="app-bg flex min-h-[100svh] items-center justify-center p-6">
        <div className="max-w-sm text-center">
          <Alert>Dein Zugang hat keine Admin-Rechte.</Alert>
          <a href="/staff" className="mt-4 inline-block text-[14.5px] font-semibold text-plum-600">
            Zur Kasse
          </a>
        </div>
      </div>
    );
  }

  const ctx: AdminCtx = { run, username: session.user.username, walletEnabled: session.walletEnabled };
  const select = (t: Tab) => {
    setTab(t);
    history.replaceState(null, '', `#${t}`);
  };

  return (
    <div className="app-bg min-h-[100svh]">
      <header className="sticky top-0 z-30 border-b border-plum-900/[0.06] bg-ivory/85 backdrop-blur-xl" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="mx-auto flex h-14 max-w-[1100px] items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" />
            <span className="rounded-full bg-plum-900/[0.06] px-2 py-0.5 text-[12px] font-semibold text-plum-700">Admin</span>
          </div>
          <div className="flex items-center gap-1">
            <a href="/staff" className="inline-flex items-center gap-1.5 rounded-[10px] px-3 py-2 text-[13.5px] font-semibold text-plum-600 hover:bg-plum-900/5">
              <ScanLine className="h-4 w-4" aria-hidden /> Kasse
            </a>
            <button type="button" onClick={session.logout} className="inline-flex items-center gap-1.5 rounded-[10px] px-3 py-2 text-[13.5px] font-semibold text-plum-700 hover:bg-plum-900/5">
              <LogOut className="h-4 w-4" aria-hidden /> Abmelden
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-[1100px] gap-1 overflow-x-auto px-3 pb-2" aria-label="Bereiche">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => select(t.id)}
              aria-current={tab === t.id ? 'page' : undefined}
              className={`shrink-0 rounded-full px-4 py-2 text-[14px] font-semibold transition ${tab === t.id ? 'bg-plum-800 text-white' : 'text-plum-700 hover:bg-plum-900/5'}`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-[1100px] px-4 pb-16 pt-6">
        {tab === 'overview' && <Overview ctx={ctx} />}
        {tab === 'customers' && <Customers ctx={ctx} />}
        {tab === 'campaign' && <Campaign ctx={ctx} />}
        {tab === 'team' && <Team ctx={ctx} />}
        {tab === 'audit' && <AuditLog ctx={ctx} />}
      </main>
    </div>
  );
}
