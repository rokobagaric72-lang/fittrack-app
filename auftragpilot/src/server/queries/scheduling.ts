import "server-only";
import { tz } from "@date-fns/tz";
import { addMonths, endOfMonth, endOfWeek, startOfMonth, startOfWeek } from "date-fns";
import type { WorkspaceContext } from "@/server/auth/context";

const APPT_COLUMNS =
  "id, title, description, location, starts_at, ends_at, status, customer_confirmed_at, assigned_to, lead_id, reminder_at, reminder_sent_at, is_demo, lead:leads(id, name, phone)";

export function parseMonth(v: unknown, timeZone: string): Date {
  const now = new Date();
  if (typeof v === "string" && /^\d{4}-\d{2}$/.test(v)) {
    const [y, m] = v.split("-").map(Number);
    if (y > 2000 && y < 2100 && m >= 1 && m <= 12) return startOfMonth(new Date(Date.UTC(y, m - 1, 15)), { in: tz(timeZone) });
  }
  return startOfMonth(now, { in: tz(timeZone) });
}

export function monthGridRange(month: Date, timeZone: string) {
  const inTz = { in: tz(timeZone) };
  const start = startOfWeek(startOfMonth(month, inTz), { ...inTz, weekStartsOn: 1 });
  const end = endOfWeek(endOfMonth(month, inTz), { ...inTz, weekStartsOn: 1 });
  return { start: new Date(start.getTime()), end: new Date(end.getTime()), prev: addMonths(month, -1), next: addMonths(month, 1) };
}

export async function listAppointmentsBetween(ctx: WorkspaceContext, from: Date, to: Date) {
  const { data, error } = await ctx.supabase
    .from("appointments")
    .select(APPT_COLUMNS)
    .eq("workspace_id", ctx.workspace.id)
    .gte("starts_at", from.toISOString())
    .lte("starts_at", to.toISOString())
    .order("starts_at")
    .limit(1000);
  if (error) throw new Error(`appointments_query_failed:${error.code}`);
  return data ?? [];
}

export async function listUpcomingAppointments(ctx: WorkspaceContext, includePast: boolean) {
  let q = ctx.supabase.from("appointments").select(APPT_COLUMNS).eq("workspace_id", ctx.workspace.id);
  q = includePast
    ? q.order("starts_at", { ascending: false }).limit(200)
    : q.gte("ends_at", new Date().toISOString()).order("starts_at").limit(200);
  const { data, error } = await q;
  if (error) throw new Error(`appointments_query_failed:${error.code}`);
  return data ?? [];
}

export async function getAppointment(ctx: WorkspaceContext, id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const { data } = await ctx.supabase.from("appointments").select(APPT_COLUMNS).eq("workspace_id", ctx.workspace.id).eq("id", id).maybeSingle();
  return data;
}

export type AppointmentRow = Awaited<ReturnType<typeof listAppointmentsBetween>>[number];

export async function listCallbacks(ctx: WorkspaceContext, opts: { assigned?: string; showDone: boolean }) {
  let q = ctx.supabase
    .from("callback_tasks")
    .select("id, title, contact_name, phone, notes, due_at, priority, status, assigned_to, reminder_sent_at, completed_at, lead_id, call_id, is_demo, lead:leads(id, name)")
    .eq("workspace_id", ctx.workspace.id);
  if (opts.assigned === "none") q = q.is("assigned_to", null);
  else if (opts.assigned) q = q.eq("assigned_to", opts.assigned);
  q = opts.showDone ? q.neq("status", "open").order("completed_at", { ascending: false, nullsFirst: false }).limit(100) : q.eq("status", "open").order("due_at").limit(500);
  const { data, error } = await q;
  if (error) throw new Error(`callbacks_query_failed:${error.code}`);
  return data ?? [];
}

export type CallbackRow = Awaited<ReturnType<typeof listCallbacks>>[number];
