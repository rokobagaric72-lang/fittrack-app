import Link from "next/link";
import { Bell } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { MobileNav } from "@/components/layout/mobile-nav";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { Button } from "@/components/ui/button";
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
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:shadow"
      >
        Zum Inhalt springen
      </a>
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground lg:flex">
        <div className="border-b border-sidebar-border px-5 py-4">
          <Link href="/dashboard" aria-label="Zum Dashboard">
            <Logo inverted />
          </Link>
          <p className="mt-3 truncate text-xs text-sidebar-muted" title={ctx.workspace.name}>
            {ctx.workspace.name}
          </p>
        </div>
        <SidebarNav {...navProps} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-card/90 px-3 backdrop-blur sm:px-6">
          <MobileNav {...navProps} workspaceName={ctx.workspace.name} />
          <span className="truncate text-sm font-medium lg:hidden">{ctx.workspace.name}</span>
          <div className="ml-auto flex items-center gap-1.5">
            <Button variant="ghost" size="icon" asChild className="relative">
              <Link href="/benachrichtigungen" aria-label={`Benachrichtigungen (${unread ?? 0} ungelesen)`}>
                <Bell />
                {(unread ?? 0) > 0 && (
                  <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-destructive ring-2 ring-card" />
                )}
              </Link>
            </Button>
            <UserMenu
              name={ctx.profile.full_name ?? ""}
              email={ctx.user.email}
              activeWorkspaceId={ctx.workspace.id}
              workspaces={ctx.memberships.map((m) => ({ id: m.id, name: m.name, roleLabel: ROLE_LABELS[m.role] }))}
            />
          </div>
        </header>
        <main id="inhalt" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
