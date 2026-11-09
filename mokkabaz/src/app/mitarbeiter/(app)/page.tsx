import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { Logo } from "@/components/ui/logo";
import { LogoutButton } from "@/components/ui/logout-button";
import { StaffScanner } from "@/components/staff/staff-scanner";
import { firstName, startOfTodayBerlin } from "@/lib/format";

export const metadata: Metadata = { title: "Scanner", robots: { index: false } };

export default async function StaffPage() {
  const session = await requireStaff();
  // Heutige Aktivität dieses Mitarbeiters
  const { count } = await createAdminClient()
    .from("stamp_transactions")
    .select("id", { count: "exact", head: true })
    .eq("actor_id", session.userId)
    .eq("kind", "scan")
    .gte("created_at", startOfTodayBerlin().toISOString());

  return (
    <div className="min-h-dvh bg-ink-950 text-cream-100">
      <header className="mx-auto flex max-w-xl items-center justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-3">
        <Logo tone="light" subline={false} />
        <div className="flex items-center gap-3 text-sm">
          {session.profile.role === "admin" && (
            <Link href="/admin" className="rounded-full px-3 py-1.5 font-semibold ring-1 ring-cream-100/25">
              Admin
            </Link>
          )}
          <LogoutButton next="/mitarbeiter/login" className="text-cream-100/70" />
        </div>
      </header>
      <main className="mx-auto max-w-xl px-5 pb-10">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <p className="text-sm text-cream-100/60">Hallo {firstName(session.profile.full_name)},</p>
            <h1 className="font-display text-3xl font-semibold">Karte scannen</h1>
          </div>
          <div className="text-right">
            <div className="font-display text-3xl font-semibold text-gold-400 tabular-nums">{count ?? 0}</div>
            <div className="text-[0.65rem] tracking-[0.15em] text-cream-100/50 uppercase">Besuche heute</div>
          </div>
        </div>
        <StaffScanner />
      </main>
    </div>
  );
}

// Benutzerbezogen – nie statisch vorrendern
export const dynamic = "force-dynamic";
