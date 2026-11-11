import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export interface DashboardStats {
  customers_total: number;
  customers_active: number;
  customers_new: number;
  customers_blocked: number;
  stamps_total: number;
  stamps_scanned: number;
  stamps_period: number;
  visits_period: number;
  rewards_earned: number;
  rewards_redeemed: number;
  rewards_open: number;
  staff_total: number;
  daily: { day: string; visits: number; stamps: number; signups: number }[];
  hourly: { hour: number; visits: number }[];
  weekday: { dow: number; visits: number }[];
  top_customers: { id: string; full_name: string; lifetime_stamps: number; rewards_earned: number }[];
  staff_activity: { id: string; full_name: string; visits: number; stamps: number }[];
}

export async function loadStats(days = 30): Promise<DashboardStats> {
  const { data, error } = await createAdminClient().rpc("dashboard_stats", { p_days: days });
  if (error) throw error;
  return data as DashboardStats;
}

/** Namen zu Profil-IDs (für Audit-Log, Historie) */
export async function profileNames(ids: (string | null)[]) {
  const unique = [...new Set(ids.filter(Boolean))] as string[];
  if (unique.length === 0) return new Map<string, string>();
  const { data } = await createAdminClient().from("profiles").select("id, full_name, email").in("id", unique);
  return new Map((data ?? []).map((p) => [p.id, p.full_name || p.email]));
}
