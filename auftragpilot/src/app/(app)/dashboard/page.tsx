import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CalendarCheck2,
  FlaskConical,
  Phone,
  PhoneCall,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";
import { CallsChart, LeadsChart } from "@/components/dashboard/calls-chart";
import { OutcomeDistribution } from "@/components/dashboard/outcome-distribution";
import { PeriodFilter } from "@/components/dashboard/period-filter";
import { StatCard } from "@/components/dashboard/stat-card";
import { ActionButton } from "@/components/shared/action-button";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { APPOINTMENT_STATUS, LEAD_STATUS, LEAD_STATUSES, URGENCY } from "@/config/labels";
import { formatDateTime, formatRelative, parsePeriod, PERIODS } from "@/lib/dates";
import { formatEuroCents } from "@/lib/format";
import { cn } from "@/lib/utils";
import { loadDemoDataAction } from "@/server/actions/demo";
import { requireWorkspace } from "@/server/auth/context";
import { can } from "@/server/auth/permissions";
import { demoDataAllowed } from "@/server/env";
import { getDashboardData } from "@/server/queries/dashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const sp = await searchParams;
  const period = parsePeriod(sp.zeitraum);
  const ctx = await requireWorkspace();
  const data = await getDashboardData(ctx, period);
  const tz = ctx.workspace.timezone;
  const isEmpty =
    data.callsInPeriod === 0 &&
    Object.keys(data.pipeline).length === 0 &&
    data.openCallbacks === 0 &&
    data.recentActivities.length === 0;
  const periodLabel = PERIODS[period].label;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={`Überblick für ${ctx.workspace.name}`}
        actions={<PeriodFilter active={period} basePath="/dashboard" />}
      />

      {sp.fehler === "keine-berechtigung" && (
        <Alert variant="warning">
          <AlertDescription>Für diesen Bereich fehlt Ihnen die Berechtigung. Wenden Sie sich an den Inhaber.</AlertDescription>
        </Alert>
      )}
      {sp.willkommen === "1" && (
        <Alert variant="success">
          <Sparkles />
          <AlertTitle>Willkommen bei AuftragPilot AI!</AlertTitle>
          <AlertDescription>
            Ihr Betrieb ist eingerichtet. Legen Sie Ihren ersten Lead oder Anruf an oder laden Sie Demo-Daten zum Ausprobieren.
          </AlertDescription>
        </Alert>
      )}

      {isEmpty && (
        <Card>
          <CardHeader>
            <CardTitle>Erste Schritte</CardTitle>
            <CardDescription>
              Noch keine Daten vorhanden. Alle Kennzahlen werden aus Ihren echten Einträgen berechnet.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button asChild>
              <Link href="/leads/neu">
                <Plus /> Lead anlegen
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/anrufe/neu">
                <Phone /> Anruf erfassen
              </Link>
            </Button>
            {can(ctx.role, "demo.manage") && demoDataAllowed() && (
              <ActionButton variant="ghost" action={loadDemoDataAction}>
                <FlaskConical /> Demo-Daten laden
              </ActionButton>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Anrufe heute" value={data.callsToday} icon={Phone} href="/anrufe"
          hint={`${data.callsInPeriod} im Zeitraum (${periodLabel})`} />
        <StatCard label="Neue Leads" value={data.newLeads} icon={Users} href="/leads" hint={`Zeitraum: ${periodLabel}`} />
        <StatCard label="Offene Rückrufe" value={data.openCallbacks} icon={PhoneCall} href="/rueckrufe"
          tone={data.overdueCallbacks > 0 ? "warning" : "default"}
          hint={data.overdueCallbacks > 0 ? `${data.overdueCallbacks} überfällig` : "Keine überfälligen"} />
        <StatCard label="Vereinbarte Termine" value={data.confirmedUpcoming} icon={CalendarCheck2} href="/termine"
          hint={`Kundenbestätigt, anstehend · ${data.proposedUpcoming} unbestätigt`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Anrufe pro Tag</CardTitle>
            <CardDescription>Nach Ergebnis – {PERIODS[period].days < 7 ? "letzte 7 Tage" : periodLabel}</CardDescription>
          </CardHeader>
          <CardContent>
            <CallsChart data={data.daily} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Angenommen vs. verpasst</CardTitle>
            <CardDescription>Anrufe im Zeitraum: {periodLabel}</CardDescription>
          </CardHeader>
          <CardContent>
            <OutcomeDistribution outcomes={data.outcomes} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Neue Leads pro Tag</CardTitle>
            <CardDescription>{PERIODS[period].days < 7 ? "Letzte 7 Tage" : periodLabel}</CardDescription>
          </CardHeader>
          <CardContent>
            <LeadsChart data={data.daily} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Lead-Pipeline</CardTitle>
            <CardDescription>Alle Leads nach Status</CardDescription>
            <CardAction>
              <Link href="/leads?ansicht=kanban" className="text-xs text-primary hover:underline">Kanban</Link>
            </CardAction>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {LEAD_STATUSES.map((s) => {
              const count = data.pipeline[s] ?? 0;
              const max = Math.max(1, ...Object.values(data.pipeline));
              return (
                <div key={s} className="flex items-center gap-3 text-sm">
                  <span className="w-36 shrink-0 text-muted-foreground">{LEAD_STATUS[s].label}</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <span className="block h-full rounded-full bg-primary/80" style={{ width: `${(count / max) * 100}%` }} />
                  </span>
                  <span className="w-8 text-right font-medium tabular">{count}</span>
                </div>
              );
            })}
            <p className="pt-2 text-xs text-muted-foreground">
              Offenes Angebotsvolumen: <span className="font-medium text-foreground">{formatEuroCents(data.openOffersCents)}</span>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Als Nächstes</CardTitle>
            <CardDescription>Rückrufe und Termine</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.nextCallbacks.length === 0 && data.nextAppointments.length === 0 && (
              <p className="text-sm text-muted-foreground">Keine offenen Rückrufe oder anstehenden Termine.</p>
            )}
            {data.nextCallbacks.length > 0 && (
              <ul className="space-y-2">
                {data.nextCallbacks.map((c) => {
                  const overdue = new Date(c.due_at) < new Date();
                  return (
                    <li key={c.id}>
                      <Link href="/rueckrufe" className="flex items-start gap-2 rounded-md p-1.5 text-sm hover:bg-muted">
                        <PhoneCall className="mt-0.5 size-4 text-muted-foreground" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{c.title}</span>
                          <span className={cn("text-xs", overdue ? "font-medium text-destructive" : "text-muted-foreground")}>
                            {overdue ? "Überfällig · " : "Fällig "}{formatDateTime(c.due_at, tz)}
                          </span>
                        </span>
                        <StatusBadge map={URGENCY} value={c.priority} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            {data.nextAppointments.length > 0 && (
              <ul className="space-y-2 border-t pt-3">
                {data.nextAppointments.map((a) => (
                  <li key={a.id}>
                    <Link href={`/termine?termin=${a.id}`} className="flex items-start gap-2 rounded-md p-1.5 text-sm hover:bg-muted">
                      <CalendarCheck2 className="mt-0.5 size-4 text-muted-foreground" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{a.title}</span>
                        <span className="text-xs text-muted-foreground">{formatDateTime(a.starts_at, tz)}</span>
                      </span>
                      <StatusBadge map={APPOINTMENT_STATUS} value={a.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Letzte Aktivitäten</CardTitle>
          <CardDescription>Änderungen an Leads, Anrufen, Terminen und Angeboten</CardDescription>
        </CardHeader>
        <CardContent>
          {data.recentActivities.length === 0 ? (
            <p className="text-sm text-muted-foreground">Noch keine Aktivitäten.</p>
          ) : (
            <ol className="divide-y">
              {data.recentActivities.map((a) => (
                <li key={a.id} className="flex items-start gap-3 py-2.5 text-sm">
                  <Activity className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate">{a.message}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatRelative(a.created_at)}
                      {a.actor ? ` · ${a.actor}` : " · System"}
                    </p>
                  </div>
                  {a.lead_id && (
                    <Link href={`/leads/${a.lead_id}`} className="shrink-0 text-xs text-primary hover:underline" aria-label="Zum Lead">
                      <ArrowRight className="size-4" />
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
