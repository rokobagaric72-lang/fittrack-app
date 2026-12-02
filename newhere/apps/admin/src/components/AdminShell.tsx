'use client';
import { BRAND } from '@newhere/config';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { StaffSessionProvider, useStaff } from '@/lib/session';
import { supabase, type StaffRole } from '@/lib/supabase';
import { Alert, Button } from './ui';

const NAV: { href: string; label: string; roles: StaffRole[] }[] = [
  { href: '/', label: 'Dashboard', roles: ['content_editor', 'content_reviewer', 'support', 'moderator'] },
  { href: '/articles', label: 'Content', roles: ['content_editor', 'content_reviewer'] },
  { href: '/sources', label: 'Official sources', roles: ['content_editor', 'content_reviewer'] },
  { href: '/feedback', label: 'User feedback', roles: ['support'] },
  { href: '/flags', label: 'Feature flags', roles: ['super_admin'] },
];

function Guard({ children }: { children: ReactNode }) {
  const { loading, session, roles, has } = useStaff();
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname === '/login';

  useEffect(() => {
    if (!loading && !session && !isLogin) router.replace('/login');
  }, [loading, session, isLogin, router]);

  if (!supabase) {
    return (
      <main className="mx-auto max-w-xl p-8">
        <Alert tone="error">Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (see README).</Alert>
      </main>
    );
  }
  if (isLogin) return <>{children}</>;
  if (loading || !session) return <main className="p-8 text-muted">Loading…</main>;
  if (roles.length === 0) {
    return (
      <main className="mx-auto max-w-xl p-8">
        <Alert tone="error">Your account has no staff role. Access is granted by a super admin only.</Alert>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:p-2">
        Skip to content
      </a>
      <nav aria-label="Main" className="w-60 shrink-0 bg-brand-dark p-5 text-white">
        <div className="mb-8 text-xl font-bold">
          {BRAND.wordmark.replace(/\.$/, '')}
          <span className="text-mint">.</span> <span className="text-sm font-normal opacity-70">Admin</span>
        </div>
        <ul className="flex flex-col gap-1">
          {NAV.filter((n) => has(...n.roles)).map((n) => (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={pathname === n.href ? 'page' : undefined}
                className={`block rounded-lg px-3 py-2 text-sm ${pathname === n.href ? 'bg-white/15 font-semibold' : 'hover:bg-white/10'}`}
              >
                {n.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-8 text-xs opacity-70">
          <p className="break-all">{session.user.email}</p>
          <p>{roles.join(', ')}</p>
        </div>
        <Button variant="secondary" className="mt-4 w-full" onClick={() => void supabase?.auth.signOut()}>
          Sign out
        </Button>
      </nav>
      <main id="main" className="flex-1 p-8">
        {children}
      </main>
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <StaffSessionProvider>
      <Guard>{children}</Guard>
    </StaffSessionProvider>
  );
}
