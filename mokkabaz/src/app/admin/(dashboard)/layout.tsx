import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { Logo } from "@/components/ui/logo";
import { AdminNav } from "@/components/admin/admin-nav";
import { LogoutButton } from "@/components/ui/logout-button";

export const metadata = { robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  return (
    <div className="min-h-dvh lg:flex">
      <aside className="sticky top-0 z-30 bg-espresso-900 text-cream-100 lg:h-dvh lg:w-64 lg:shrink-0">
        <div className="flex items-center justify-between px-5 py-4 lg:py-7">
          <Link href="/admin">
            <Logo tone="light" />
          </Link>
          <div className="lg:hidden">
            <LogoutButton next="/admin/login" className="text-cream-100/70" />
          </div>
        </div>
        <AdminNav />
        <div className="absolute inset-x-0 bottom-0 hidden border-t border-cream-100/10 p-5 text-sm lg:block">
          <div className="truncate font-semibold">{session.profile.full_name || session.email}</div>
          <div className="truncate text-xs text-cream-100/50">{session.email}</div>
          <div className="mt-3 flex gap-4">
            <Link href="/mitarbeiter" className="font-semibold text-gold-400 hover:underline">
              Scanner
            </Link>
            <LogoutButton next="/admin/login" className="text-cream-100/70" />
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}

// Benutzerbezogen – nie statisch vorrendern
export const dynamic = "force-dynamic";
