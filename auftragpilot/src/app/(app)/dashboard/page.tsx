import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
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
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { APPOINTMENT_STATUS, LEAD_STATUS, LEAD_STATUSES, URGENCY } from "@/config/labels";
import { formatDateTime, formatRelative, formatTime, greeting, parsePeriod, PERIODS, todayLong } from "@/lib/dates";
import { formatEuroCents } from "@/lib/format";
import { cn } from "@/lib/utils";
import { loadDemoDataAction } from "@/server/actions/demo";
import { requireWorkspace } from "@/server/auth/context";
import { can } from "@/server/auth/permissions";
import { demoDataAllowed } from "@/server/env";
import { getDashboardData, type DashboardData } from "@/server/queries/dashboard";

export const metadata: Metadata = { title: "Übersicht" };

const PIPELINE_COLORS: Record<string, string> = {
  new: "bg-ios-blue",
  contacted: "bg-ios-teal",
  appointment_scheduled: "bg-ios-indigo",
  offer_created: "bg-ios-orange",
  won: "bg-ios-green",
  lost: "bg-ios-gray",
};

function daySummary(d: DashboardData): string {
  if (d.overdueCallbacks > 0) {
    return d.overdueCallbacks === 1 ? "Ein Rückruf wartet schon – am besten gleich erledigen." : `${d.overdueCallbacks} Rückrufe warten schon auf Sie.`;
  }
  if (d.openCallbacks > 0) {
    return d.openCallbacks === 1 ? "Heute steht ein Rückruf an. Alles im Griff." : `${d.openCallbacks} Rückrufe stehen an. Alles im Griff.`;
  }
  if (d.confirmedUpcoming > 0) return "Keine offenen Rückrufe. Ihre nächsten Termine sind bestätigt.";
  return "Alles erledigt. Ihr Büro ist auf dem neuesten Stand.";
}

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const sp = await searchParams;
  const period = parsePeriod(sp.zeitraum);
  const ctx = await requireWorkspace();
  const data = await getDashboardData(ctx, period);
  const tz = ctx.workspace.timezone;
  const firstName = (ctx.profile.full_name ?? "").split(" ")[0];
  const isEmpty =
    data.callsInPeriod === 0 && Object.keys(data.pipeline).length === 0 && data.openCallbacks === 0 && data.recentActivities.length === 0;
  const periodLabel = PERIODS[period].label;
  const chartLabel = PERIODS[period].days < 7 ? "Letzte 7 Tage" : periodLabel;
  const allClear = data.openCallbacks === 0;

  return (
    <div className="space-y-8">
      {/* Begrüßung */}
      <section className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          <p className="text-[15px] font-semibold text-muted-foreground capitalize">{todayLong(tz)}</p>
          <h1 className="text-[40px] leading-[1.05] font-bold tracking-[-0.035em] sm:text-[52px]">
            {greeting(tz)}{firstName ? `, ${firstName}` : ""}.
          </h1>
          <p className="max-w-xl text-[19px] leading-snug text-muted-foreground text-balance">{daySummary(data)}</p>
        </div>
        <PeriodFilter active={period} basePath="/dashboard" />
      </section>

      {sp.fehler === "keine-berechtigung" && (
        <Alert variant="warning">
          <AlertDescription>Für diesen Bereich fehlt Ihnen die Berechtigung. Wenden Sie sich an den Inhaber.</AlertDescription>
        </Alert>
      )}
      {sp.willkommen === "1" && (
        <Alert variant="success" className="appear">
          <Sparkles />
          <AlertTitle>Willkommen bei AuftragPilot!</AlertTitle>
          <AlertDescription>Ihr Betrieb ist eingerichtet. Schön, dass Sie da sind.</AlertDescription>
        </Alert>
      )}

      {isEmpty && (
        <section className="appear relative overflow-hidden rounded-[32px] bg-gradient-to-br from-[#0a84ff] via-[#5856d6] to-[#af52de] p-8 text-white shadow-float sm:p-10">
          <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-80 rounded-full bg-white/15 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-32 left-1/3 size-80 rounded-full bg-[#5ac8fa]/30 blur-3xl" />
          <div className="relative max-w-xl space-y-4">
            <p className="text-[15px] font-semibold text-white/80">Erste Schritte</p>
            <h2 className="text-[30px] leading-tight font-bold tracking-[-0.03em] sm:text-[36px]">Ihre erste Anfrage ist nur einen Klick entfernt.</h2>
            <p className="text-[17px] text-white/85">
              Alle Zahlen hier entstehen aus Ihren echten Einträgen. Legen Sie los – oder schauen Sie sich alles mit Beispieldaten an.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button asChild className="bg-white text-[#1d1d1f] shadow-none hover:bg-white/90">
                <Link href="/leads/neu"><Plus /> Lead anlegen</Link>
              </Button>
              <Button asChild className="bg-white/15 text-white shadow-none backdrop-blur hover:bg-white/25">
                <Link href="/anrufe/neu"><Phone /> Anruf erfassen</Link>
              </Button>
              {can(ctx.role, "demo.manage") && demoDataAllowed() && (
                <ActionButton className="bg-white/15 text-white shadow-none backdrop-blur hover:bg-white/25" action={loadDemoDataAction}>
                  <FlaskConical /> Demo-Daten laden
                </ActionButton>
              )}
            </div>
          </div>
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="appear appear-delay-1"><StatCard label="Anrufe heute" value={data.callsToday} icon={Phone} tile="bg-ios-green" href="/anrufe"
          hint={`${data.callsInPeriod} im Zeitraum · ${periodLabel}`} /></div>
        <div className="appear appear-delay-2"><StatCard label="Neue Leads" value={data.newLeads} icon={Users} tile="bg-ios-orange" href="/leads" hint={periodLabel} /></div>
        <div className="appear appear-delay-3"><StatCard label="Offene Rückrufe" value={data.openCallbacks} icon={PhoneCall} tile="bg-ios-teal" href="/rueckrufe"
          tone={data.overdueCallbacks > 0 ? "warning" : "default"}
          hint={data.overdueCallbacks > 0 ? `${data.overdueCallbacks} überfällig` : "Nichts überfällig"} /></div>
        <div className="appear appear-delay-4"><StatCard label="Vereinbarte Termine" value={data.confirmedUpcoming} icon={CalendarCheck2} tile="bg-ios-red" href="/termine"
          hint={`Vom Kunden bestätigt · ${data.proposedUpcoming} offen`} /></div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Anrufe</CardTitle>
            <CardDescription>Pro Tag nach Ergebnis · {chartLabel}</CardDescription>
          </CardHeader>
          <CardContent><CallsChart data={data.daily} /></CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Erreichbarkeit</CardTitle>
            <CardDescription>Angenommen vs. verpasst · {periodLabel}</CardDescription>
          </CardHeader>
          <CardContent>
            {data.callsInPeriod > 0 && (
              <p className="mb-5 text-[44px] leading-none font-semibold tracking-[-0.04em] tabular">
                {Math.round((data.outcomes.answered / data.callsInPeriod) * 100)}
                <span className="text-[24px] text-muted-foreground"> %</span>
                <span className="mt-1 block text-[13px] font-normal tracking-normal text-muted-foreground">der Anrufe angenommen</span>
              </p>
            )}
            <OutcomeDistribution outcomes={data.outcomes} />
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Als Nächstes</CardTitle>
            <CardDescription>Rückrufe und Termine</CardDescription>
          </CardHeader>
          <CardContent className="space-y-1">
            {allClear && data.nextAppointments.length === 0 && (
              <div className="flex flex-col items-center py-6 text-center">
                <CheckCircle2 className="mb-3 size-10 text-ios-green" strokeWidth={1.6} />
                <p className="text-[17px] font-semibold">Alles erledigt</p>
                <p className="text-[14px] text-muted-foreground">Keine Rückrufe und keine anstehenden Termine.</p>
              </div>
            )}
            {data.nextCallbacks.map((c) => {
              const overdue = new Date(c.due_at) < new Date();
              return (
                <Link key={c.id} href="/rueckrufe" className="-mx-2 flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-black/[0.035]">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-ios-teal text-white"><PhoneCall className="size-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">{c.title}</span>
                    <span className={cn("text-[13px]", overdue ? "font-medium text-[#c4150b]" : "text-muted-foreground")}>
                      {overdue ? "Überfällig · " : ""}{formatDateTime(c.due_at, tz)}
                    </span>
                  </span>
                  {c.priority !== "normal" && <StatusBadge map={URGENCY} value={c.priority} />}
                </Link>
              );
            })}
            {data.nextAppointments.map((a) => (
              <Link key={a.id} href={`/termine?termin=${a.id}`} className="-mx-2 flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-black/[0.035]">
                <span className="inline-flex size-9 shrink-0 flex-col items-center justify-center rounded-[10px] bg-ios-red text-white">
                  <CalendarCheck2 className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{a.title}</span>
                  <span className="text-[13px] text-muted-foreground">{formatDateTime(a.starts_at, tz)}</span>
                </span>
                <StatusBadge map={APPOINTMENT_STATUS} value={a.status} />
              </Link>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Pipeline</CardTitle>
            <CardDescription>Alle Leads nach Status</CardDescription>
            <CardAction>
              <Link href="/leads?ansicht=kanban" className="text-[14px] text-primary hover:underline">Board</Link>
            </CardAction>
          </CardHeader>
          <CardContent className="space-y-3">
            {LEAD_STATUSES.map((s) => {
              const count = data.pipeline[s] ?? 0;
              const max = Math.max(1, ...Object.values(data.pipeline));
              return (
                <div key={s} className="space-y-1.5">
                  <div className="flex justify-between text-[14px]">
                    <span className="text-muted-foreground">{LEAD_STATUS[s].label}</span>
                    <span className="font-semibold tabular">{count}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-black/[0.05]">
                    <div className={cn("h-full rounded-full transition-all duration-700", PIPELINE_COLORS[s])} style={{ width: `${(count / max) * 100}%` }} />
                  </div>
                </div>
              );
            })}
            <div className="mt-2 rounded-2xl bg-black/[0.03] p-4">
              <p className="text-[13px] text-muted-foreground">Offenes Angebotsvolumen</p>
              <p className="text-[26px] font-semibold tracking-[-0.03em] tabular">{formatEuroCents(data.openOffersCents)}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Neue Leads</CardTitle>
            <CardDescription>Pro Tag · {chartLabel}</CardDescription>
          </CardHeader>
          <CardContent><LeadsChart data={data.daily} /></CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Zuletzt passiert</CardTitle>
          <CardDescription>Was sich bei Leads, Anrufen, Terminen und Angeboten getan hat</CardDescription>
        </CardHeader>
        <CardContent>
          {data.recentActivities.length === 0 ? (
            <p className="text-[15px] text-muted-foreground">Noch ist es ruhig hier.</p>
          ) : (
            <ol className="divide-y divide-black/[0.06]">
              {data.recentActivities.map((a) => (
                <li key={a.id} className="flex items-center gap-3 py-3">
                  <Avatar name={a.actor ?? "System"} className="size-9" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px]">{a.message}</p>
                    <p className="text-[13px] text-muted-foreground">
                      {a.actor ?? "Automatisch"} · {formatRelative(a.created_at)} · {formatTime(a.created_at, tz)} Uhr
                    </p>
                  </div>
                  {a.lead_id && (
                    <Link href={`/leads/${a.lead_id}`} className="inline-flex size-8 items-center justify-center rounded-full text-black/30 transition-colors hover:bg-black/[0.05] hover:text-primary" aria-label="Zum Lead">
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
