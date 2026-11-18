import "server-only";
import { CALL_OUTCOMES, CALL_STATUSES } from "@/config/labels";
import type { WorkspaceContext } from "@/server/auth/context";
import { PAGE_SIZE, ilikeOr, parsePage, pickEnum, sanitizeSearch } from "./search";

export function parseCallFilters(sp: Record<string, string | string[] | undefined>) {
  return {
    q: sanitizeSearch(sp.q),
    status: pickEnum(CALL_STATUSES, sp.status),
    outcome: pickEnum(CALL_OUTCOMES, sp.ergebnis),
    page: parsePage(sp.seite),
  };
}
export type CallFilters = ReturnType<typeof parseCallFilters>;

export async function listCalls(ctx: WorkspaceContext, f: CallFilters) {
  let query = ctx.supabase
    .from("calls")
    .select(
      "id, started_at, caller_name, caller_phone, duration_seconds, status, outcome, direction, source, summary, lead_id, needs_review, is_demo, lead:leads(id, name)",
      { count: "exact" },
    )
    .eq("workspace_id", ctx.workspace.id)
    .order("started_at", { ascending: false })
    .range((f.page - 1) * PAGE_SIZE, f.page * PAGE_SIZE - 1);
  if (f.q) query = query.or(ilikeOr(["caller_name", "caller_phone", "summary"], f.q));
  if (f.status) query = query.eq("status", f.status);
  if (f.outcome) query = query.eq("outcome", f.outcome);
  const { data, count, error } = await query;
  if (error) throw new Error(`calls_query_failed:${error.code}`);
  return { calls: data ?? [], total: count ?? 0 };
}

export async function getCall(ctx: WorkspaceContext, id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const { data: call } = await ctx.supabase
    .from("calls")
    .select("*, lead:leads(id, name, phone, status, urgency)")
    .eq("workspace_id", ctx.workspace.id)
    .eq("id", id)
    .maybeSingle();
  if (!call) return null;
  const { data: callbacks } = await ctx.supabase
    .from("callback_tasks")
    .select("id, title, due_at, status")
    .eq("workspace_id", ctx.workspace.id)
    .eq("call_id", id)
    .order("due_at");
  return { call, callbacks: callbacks ?? [] };
}
