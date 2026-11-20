import Link from "next/link";
import { Bell } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { MobileNav } from "@/components/layout/mobile-nav";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { Avatar } from "@/components/ui/avatar";
import { requireWorkspace } from "@/server/auth/context";
import { ROLE_LABELS } from "@/server/auth/permissions";
import { isPlatformAdmin } from "@/server/admin/guard";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const ctx = await requireWorkspace();
  const [{ count: unread }, platformAdmin] = await Promise.all([
    ctx.supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", ctx.workspace.id)
      .eq("user_id", ctx.user.id)
      .is("read_at", null),
    isPlatformAdmin(ctx.user.id, ctx.user.email),
  ]);
  const isOwner = ctx.role === "owner";
  const navProps = { isOwner, isPlatformAdmin: platformAdmin, unread: unread ?? 0 };

  return (
    <div className="flex min-h-dvh">
      <a
        href="#inhalt"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-card focus:px-4 focus:py-2 focus:shadow-float"
      >
        Zum Inhalt springen
      </a>
      <aside className="sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar backdrop-blur-2xl lg:flex">
        <div className="px-5 pt-6 pb-1">
          <Link href="/dashboard" aria-label="Zur Übersicht">
            <Logo />
          </Link>
        </div>
        <SidebarNav {...navProps} />
        <div className="m-3 flex items-center gap-3 rounded-2xl bg-white/70 p-3 shadow-card">
          <Avatar name={ctx.workspace.name} className="size-9 rounded-[10px]" />
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold tracking-[-0.01em]" title={ctx.workspace.name}>{ctx.workspace.name}</p>
            <p className="text-[12px] text-muted-foreground">{ROLE_LABELS[ctx.role]}</p>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-black/[0.06] px-3 sm:px-6">
          <MobileNav {...navProps} workspaceName={ctx.workspace.name} />
          <span className="truncate text-[15px] font-semibold lg:hidden">{ctx.workspace.name}</span>
          <div className="ml-auto flex items-center gap-1.5">
            <Link
              href="/benachrichtigungen"
              aria-label={`Mitteilungen (${unread ?? 0} ungelesen)`}
              className="relative inline-flex size-10 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-black/[0.05]"
            >
              <Bell className="size-[19px]" />
              {(unread ?? 0) > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[18px] rounded-full bg-ios-red px-1 text-center text-[11px] leading-[18px] font-semibold text-white ring-2 ring-white tabular">
                  {(unread ?? 0) > 9 ? "9+" : unread}
                </span>
              )}
            </Link>
            <UserMenu
              name={ctx.profile.full_name ?? ""}
              email={ctx.user.email}
              activeWorkspaceId={ctx.workspace.id}
              workspaces={ctx.memberships.map((m) => ({ id: m.id, name: m.name, roleLabel: ROLE_LABELS[m.role] }))}
            />
          </div>
        </header>
        <main id="inhalt" className="appear mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-8 lg:py-12">
          {children}
        </main>
      </div>
    </div>
  );
}
