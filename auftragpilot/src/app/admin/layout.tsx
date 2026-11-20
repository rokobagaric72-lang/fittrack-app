import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { requirePlatformAdmin } from "@/server/admin/guard";
import { AdminNav } from "./admin-nav";

export const metadata: Metadata = { title: { default: "Plattform-Admin", template: "%s · Admin · AuftragPilot AI" } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const session = await requirePlatformAdmin();
  return (
    <div className="min-h-dvh">
      <header className="glass sticky top-0 z-30 border-b border-black/[0.06]">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/dashboard"><Logo /></Link>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#1d1d1f] px-2.5 py-0.5 text-[12px] font-semibold text-white"><ShieldAlert className="size-3.5" /> Plattform-Admin</span>
          </div>
          <AdminNav />
          <span className="truncate text-[13px] text-muted-foreground">{session.user.email}</span>
        </div>
      </header>
      <main className="appear mx-auto max-w-7xl px-4 py-10 sm:px-6">{children}</main>
    </div>
  );
}
