import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, Bell, BellRing, CalendarClock, CheckCheck, FileText, PhoneCall, PlugZap, Trash2, UserCheck } from "lucide-react";
import { ActionButton } from "@/components/shared/action-button";
import { EmptyState } from "@/components/shared/empty-state";
import { NotificationLink } from "@/components/shared/notification-link";
import { PageHeader } from "@/components/shared/page-header";
import { ViewToggle } from "@/components/shared/view-toggle";
import { Card } from "@/components/ui/card";
import { formatRelative } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { deleteReadNotificationsAction, markAllNotificationsReadAction } from "@/server/actions/notifications";
import { requireWorkspace } from "@/server/auth/context";

export const metadata: Metadata = { title: "Benachrichtigungen" };

const ICONS = {
  new_inquiry: BellRing,
  urgent_inquiry: AlertTriangle,
  callback_due: PhoneCall,
  offer_follow_up_due: FileText,
  appointment_reminder: CalendarClock,
  integration_error: PlugZap,
  assignment: UserCheck,
  system: Bell,
} as const;

export default async function NotificationsPage({ searchParams }: PageProps<"/benachrichtigungen">) {
  const sp = await searchParams;
  const onlyUnread = sp.ansicht !== "alle";
  const ctx = await requireWorkspace();
  let q = ctx.supabase.from("notifications").select("*").eq("workspace_id", ctx.workspace.id).eq("user_id", ctx.user.id)
    .order("created_at", { ascending: false }).limit(100);
  if (onlyUnread) q = q.is("read_at", null);
  const { data } = await q;
  const items = data ?? [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Benachrichtigungen"
        description={<>Neue und dringende Anfragen, fällige Rückrufe und Integrationsfehler. E-Mail-Benachrichtigungen unter <Link href="/einstellungen/benachrichtigungen" className="text-primary hover:underline">Einstellungen</Link>.</>}
        actions={
          <>
            <ViewToggle basePath="/benachrichtigungen" active={onlyUnread ? "ungelesen" : "alle"} params={sp}
              views={[{ key: "ungelesen", label: "Ungelesen", icon: BellRing }, { key: "alle", label: "Alle", icon: Bell }]} />
            <ActionButton variant="outline" action={markAllNotificationsReadAction}><CheckCheck /> Alle gelesen</ActionButton>
            {!onlyUnread && <ActionButton variant="ghost" action={deleteReadNotificationsAction}><Trash2 /> Gelesene löschen</ActionButton>}
          </>
        }
      />
      {items.length === 0 ? (
        <EmptyState icon={Bell} title={onlyUnread ? "Keine ungelesenen Benachrichtigungen" : "Keine Benachrichtigungen"} description="Sie sind auf dem aktuellen Stand." />
      ) : (
        <Card className="gap-0 divide-y py-0">
          {items.map((n) => {
            const Icon = ICONS[n.type as keyof typeof ICONS] ?? Bell;
            const urgent = n.type === "urgent_inquiry" || n.type === "integration_error";
            return (
              <NotificationLink key={n.id} id={n.id} href={n.link} unread={!n.read_at}>
                <div className={cn("flex gap-3 p-4 hover:bg-muted/50", !n.read_at && "bg-accent/30")}>
                  <span className={cn("mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full", urgent ? "bg-destructive/10 text-destructive" : "bg-accent text-accent-foreground")}>
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={cn("text-sm", !n.read_at && "font-semibold")}>{n.title}</p>
                    {n.body && <p className="line-clamp-2 text-sm text-muted-foreground">{n.body}</p>}
                    <p className="mt-0.5 text-xs text-muted-foreground">{formatRelative(n.created_at)}</p>
                  </div>
                  {!n.read_at && <span className="mt-2 size-2 shrink-0 rounded-full bg-brand-accent" aria-label="Ungelesen" />}
                </div>
              </NotificationLink>
            );
          })}
        </Card>
      )}
    </div>
  );
}
