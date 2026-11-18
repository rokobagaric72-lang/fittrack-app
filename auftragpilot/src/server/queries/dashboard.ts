import "server-only";
import { addDays } from "date-fns";
import { dayKey, dayRange, periodRange, PERIODS, type PeriodKey } from "@/lib/dates";
import type { WorkspaceContext } from "@/server/auth/context";

export type DailyPoint = { day: string; answered: number; missed: number; voicemail: number; leads: number };

export type DashboardData = {
  period: PeriodKey;
  callsToday: number;
  callsInPeriod: number;
  newLeads: number;
  openCallbacks: number;
  overdueCallbacks: number;
  confirmedUpcoming: number;
  proposedUpcoming: number;
  outcomes: { answered: number; missed: number; voicemail: number };
  daily: DailyPoint[];
  pipeline: Record<string, number>;
  openOffersCents: number;
  recentActivities: { id: string; message: string; created_at: string; lead_id: string | null; type: string; actor: string | null }[];
  nextCallbacks: { id: string; title: string; due_at: string; priority: string; phone: string | null }[];
  nextAppointments: { id: string; title: string; starts_at: string; status: string }[];
};

/** Alle Kennzahlen werden live aus den Daten des aktiven Workspaces berechnet. */
export async function getDashboardData(ctx: WorkspaceContext, period: PeriodKey): Promise<DashboardData> {
  const ws = ctx.workspace.id;
  const tz = ctx.workspace.timezone;
  const now = new Date();
  const today = dayRange(tz, now);
  const range = periodRange(period, tz, now);
  // Diagramm zeigt mindestens 7 Tage, damit „Heute“ nicht leer wirkt
  const chartRange = periodRange(PERIODS[period].days < 7 ? "7d" : period, tz, now);
  const sb = ctx.supabase;

  const [
    callsToday,
    callsPeriod,
    leadsPeriod,
    openCallbacks,
    overdueCallbacks,
    confirmedUpcoming,
    proposedUpcoming,
    chartCalls,
    chartLeads,
    pipelineRows,
    openOffers,
    activities,
    nextCallbacks,
    nextAppointments,
  ] = await Promise.all([
    sb.from("calls").select("id", { count: "exact", head: true }).eq("workspace_id", ws)
      .gte("started_at", today.from.toISOString()).lt("started_at", today.to.toISOString()),
    sb.from("calls").select("outcome").eq("workspace_id", ws)
      .gte("started_at", range.from.toISOString()).lt("started_at", range.to.toISOString()).limit(20000),
    sb.from("leads").select("id", { count: "exact", head: true }).eq("workspace_id", ws)
      .gte("created_at", range.from.toISOString()).lt("created_at", range.to.toISOString()),
    sb.from("callback_tasks").select("id", { count: "exact", head: true }).eq("workspace_id", ws).eq("status", "open"),
    sb.from("callback_tasks").select("id", { count: "exact", head: true }).eq("workspace_id", ws).eq("status", "open")
      .lt("due_at", now.toISOString()),
    sb.from("appointments").select("id", { count: "exact", head: true }).eq("workspace_id", ws).eq("status", "confirmed")
      .gte("starts_at", now.toISOString()),
    sb.from("appointments").select("id", { count: "exact", head: true }).eq("workspace_id", ws).eq("status", "proposed")
      .gte("starts_at", now.toISOString()),
    sb.from("calls").select("started_at, outcome").eq("workspace_id", ws)
      .gte("started_at", chartRange.from.toISOString()).lt("started_at", chartRange.to.toISOString()).limit(20000),
    sb.from("leads").select("created_at").eq("workspace_id", ws)
      .gte("created_at", chartRange.from.toISOString()).lt("created_at", chartRange.to.toISOString()).limit(20000),
    sb.from("leads").select("status").eq("workspace_id", ws).limit(20000),
    sb.from("offers").select("amount_cents").eq("workspace_id", ws).in("status", ["open", "followed_up"]).limit(5000),
    sb.from("activities").select("id, message, created_at, lead_id, type, actor:profiles(full_name, email)")
      .eq("workspace_id", ws).order("created_at", { ascending: false }).limit(8),
    sb.from("callback_tasks").select("id, title, due_at, priority, phone").eq("workspace_id", ws).eq("status", "open")
      .order("due_at", { ascending: true }).limit(5),
    sb.from("appointments").select("id, title, starts_at, status").eq("workspace_id", ws)
      .in("status", ["proposed", "confirmed"]).gte("starts_at", now.toISOString())
      .order("starts_at", { ascending: true }).limit(5),
  ]);

  const firstError = [callsToday, callsPeriod, leadsPeriod, chartCalls, chartLeads, activities].find((r) => r.error);
  if (firstError?.error) throw new Error(`dashboard_query_failed:${firstError.error.code}`);

  const outcomes = { answered: 0, missed: 0, voicemail: 0 };
  for (const c of callsPeriod.data ?? []) outcomes[c.outcome as keyof typeof outcomes]++;

  const days: DailyPoint[] = [];
  for (let d = new Date(chartRange.from); d < chartRange.to; d = addDays(d, 1)) {
    days.push({ day: dayKey(d, tz), answered: 0, missed: 0, voicemail: 0, leads: 0 });
  }
  const byDay = new Map(days.map((p) => [p.day, p]));
  for (const c of chartCalls.data ?? []) {
    const p = byDay.get(dayKey(c.started_at, tz));
    if (p) p[c.outcome as "answered" | "missed" | "voicemail"]++;
  }
  for (const l of chartLeads.data ?? []) {
    const p = byDay.get(dayKey(l.created_at, tz));
    if (p) p.leads++;
  }

  const pipeline: Record<string, number> = {};
  for (const l of pipelineRows.data ?? []) pipeline[l.status] = (pipeline[l.status] ?? 0) + 1;

  return {
    period,
    callsToday: callsToday.count ?? 0,
    callsInPeriod: (callsPeriod.data ?? []).length,
    newLeads: leadsPeriod.count ?? 0,
    openCallbacks: openCallbacks.count ?? 0,
    overdueCallbacks: overdueCallbacks.count ?? 0,
    confirmedUpcoming: confirmedUpcoming.count ?? 0,
    proposedUpcoming: proposedUpcoming.count ?? 0,
    outcomes,
    daily: days,
    pipeline,
    openOffersCents: (openOffers.data ?? []).reduce((s, o) => s + Number(o.amount_cents), 0),
    recentActivities: (activities.data ?? []).map((a) => ({
      id: a.id,
      message: a.message,
      created_at: a.created_at,
      lead_id: a.lead_id,
      type: a.type,
      actor: a.actor?.full_name || a.actor?.email || null,
    })),
    nextCallbacks: nextCallbacks.data ?? [],
    nextAppointments: nextAppointments.data ?? [],
  };
}
