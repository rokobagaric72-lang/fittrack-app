import "server-only";
import { LEAD_SOURCES, LEAD_STATUSES, URGENCIES } from "@/config/labels";
import type { WorkspaceContext } from "@/server/auth/context";
import { PAGE_SIZE, ilikeOr, parsePage, pickEnum, sanitizeSearch } from "./search";

export type LeadFilters = {
  q: string;
  status?: (typeof LEAD_STATUSES)[number];
  urgency?: (typeof URGENCIES)[number];
  source?: (typeof LEAD_SOURCES)[number];
  assigned?: string;
  page: number;
};

export function parseLeadFilters(sp: Record<string, string | string[] | undefined>): LeadFilters {
  const assigned = typeof sp.zustaendig === "string" && /^[0-9a-f-]{36}$|^none$/.test(sp.zustaendig) ? sp.zustaendig : undefined;
  return {
    q: sanitizeSearch(sp.q),
    status: pickEnum(LEAD_STATUSES, sp.status),
    urgency: pickEnum(URGENCIES, sp.dringlichkeit),
    source: pickEnum(LEAD_SOURCES, sp.quelle),
    assigned,
    page: parsePage(sp.seite),
  };
}

const LIST_COLUMNS =
  "id, name, phone, email, city, trade, urgency, source, status, assigned_to, needs_review, is_demo, created_at, updated_at, problem_description";

export async function listLeads(ctx: WorkspaceContext, f: LeadFilters, opts: { all?: boolean } = {}) {
  let query = ctx.supabase
    .from("leads")
    .select(LIST_COLUMNS, { count: "exact" })
    .eq("workspace_id", ctx.workspace.id)
    .order("created_at", { ascending: false });
  if (f.q) query = query.or(ilikeOr(["name", "phone", "email", "city", "problem_description"], f.q));
  if (f.status) query = query.eq("status", f.status);
  if (f.urgency) query = query.eq("urgency", f.urgency);
  if (f.source) query = query.eq("source", f.source);
  if (f.assigned === "none") query = query.is("assigned_to", null);
  else if (f.assigned) query = query.eq("assigned_to", f.assigned);
  if (opts.all) query = query.limit(500);
  else query = query.range((f.page - 1) * PAGE_SIZE, f.page * PAGE_SIZE - 1);
  const { data, count, error } = await query;
  if (error) throw new Error(`leads_query_failed:${error.code}`);
  return { leads: data ?? [], total: count ?? 0 };
}

export type LeadListItem = Awaited<ReturnType<typeof listLeads>>["leads"][number];

export async function getLead(ctx: WorkspaceContext, id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const ws = ctx.workspace.id;
  const sb = ctx.supabase;
  const { data: lead } = await sb.from("leads").select("*").eq("workspace_id", ws).eq("id", id).maybeSingle();
  if (!lead) return null;
  const [calls, appointments, callbacks, offers, activities] = await Promise.all([
    sb.from("calls").select("id, started_at, caller_name, caller_phone, outcome, status, duration_seconds, summary")
      .eq("workspace_id", ws).eq("lead_id", id).order("started_at", { ascending: false }),
    sb.from("appointments").select("id, title, starts_at, ends_at, status")
      .eq("workspace_id", ws).eq("lead_id", id).order("starts_at", { ascending: false }),
    sb.from("callback_tasks").select("id, title, due_at, status, priority")
      .eq("workspace_id", ws).eq("lead_id", id).order("due_at", { ascending: false }),
    sb.from("offers").select("id, title, amount_cents, status, offer_date, follow_up_date")
      .eq("workspace_id", ws).eq("lead_id", id).order("offer_date", { ascending: false }),
    sb.from("activities").select("id, type, message, created_at, actor:profiles(full_name, email)")
      .eq("workspace_id", ws).eq("lead_id", id).order("created_at", { ascending: false }).limit(100),
  ]);
  return {
    lead,
    calls: calls.data ?? [],
    appointments: appointments.data ?? [],
    callbacks: callbacks.data ?? [],
    offers: offers.data ?? [],
    activities: activities.data ?? [],
  };
}

/** Kompakte Lead-Auswahl für Verknüpfungen in Formularen. */
export async function leadOptions(ctx: WorkspaceContext) {
  const { data } = await ctx.supabase
    .from("leads")
    .select("id, name, phone")
    .eq("workspace_id", ctx.workspace.id)
    .order("created_at", { ascending: false })
    .limit(300);
  return (data ?? []).map((l) => ({ value: l.id, label: l.phone ? `${l.name} · ${l.phone}` : l.name }));
}
