import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export function monthStartIso(now = new Date()): string {
  return new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
}

export async function loadAdminOverview() {
  const admin = createSupabaseAdminClient();
  const monthStart = monthStartIso();
  const dbStart = performance.now();
  const [ws, users, subs, calls, leads, failed] = await Promise.all([
    admin.from("workspaces").select("id", { count: "exact", head: true }),
    admin.from("profiles").select("id", { count: "exact", head: true }),
    admin.from("subscriptions").select("status").limit(10_000),
    admin.from("usage_records").select("id", { count: "exact", head: true }).eq("metric", "call").gte("occurred_at", monthStart),
    admin.from("usage_records").select("id", { count: "exact", head: true }).eq("metric", "lead").gte("occurred_at", monthStart),
    admin.from("webhook_events").select("id", { count: "exact", head: true }).in("status", ["failed", "rejected"])
      .gte("received_at", new Date(Date.now() - 7 * 86_400_000).toISOString()),
  ]);
  const byStatus: Record<string, number> = {};
  for (const s of subs.data ?? []) byStatus[s.status] = (byStatus[s.status] ?? 0) + 1;
  return {
    dbOk: !ws.error,
    dbMs: Math.round(performance.now() - dbStart),
    workspaces: ws.count ?? 0,
    users: users.count ?? 0,
    calls: calls.count ?? 0,
    leads: leads.count ?? 0,
    failedWebhooks: failed.count ?? 0,
    byStatus,
  };
}
