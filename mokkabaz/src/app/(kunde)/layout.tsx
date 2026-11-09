import Link from "next/link";
import { Logo } from "@/components/ui/logo";
import { requireCustomer } from "@/lib/auth";
import { initials } from "@/lib/format";

export default async function CustomerLayout({ children }: { children: React.ReactNode }) {
  const session = await requireCustomer();
  return (
    <div className="min-h-dvh bg-[radial-gradient(110%_50%_at_50%_0%,#efe5d6_0%,#f7f1e8_70%)]">
      <header className="sticky top-0 z-30 border-b border-sand-300/50 bg-cream-100/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-xl items-center justify-between px-5">
          <Link href="/karte" aria-label="Zur Stempelkarte">
            <Logo subline={false} />
          </Link>
          <nav className="flex items-center gap-2">
            {session.profile.role !== "customer" && (
              <Link
                href={session.profile.role === "admin" ? "/admin" : "/mitarbeiter"}
                className="rounded-full px-3 py-1.5 text-xs font-semibold text-coffee-800 ring-1 ring-sand-300"
              >
                {session.profile.role === "admin" ? "Admin" : "Team"}
              </Link>
            )}
            <Link
              href="/profil"
              aria-label="Mein Profil"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-espresso-900 text-sm font-semibold text-cream-100"
            >
              {initials(session.profile.full_name)}
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-xl px-5 pt-6 pb-16 safe-bottom">{children}</main>
    </div>
  );
}

// Benutzerbezogen – nie statisch vorrendern
export const dynamic = "force-dynamic";
