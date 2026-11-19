import "server-only";
import { tz } from "@date-fns/tz";
import { startOfMonth } from "date-fns";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export type UsageSummary = { call: number; lead: number; ai_extraction: number };

/** Nutzung im laufenden Kalendermonat (Workspace-Zeitzone), Demo-Daten ausgenommen. */
export async function monthlyUsage(sb: SupabaseClient<Database>, workspaceId: string, timeZone: string): Promise<UsageSummary> {
  const from = new Date(startOfMonth(new Date(), { in: tz(timeZone) }).getTime()).toISOString();
  const metrics = ["call", "lead", "ai_extraction"] as const;
  const counts = await Promise.all(
    metrics.map((m) =>
      sb.from("usage_records").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId).eq("metric", m).gte("occurred_at", from),
    ),
  );
  return { call: counts[0].count ?? 0, lead: counts[1].count ?? 0, ai_extraction: counts[2].count ?? 0 };
}
