import { NextResponse } from "next/server";
import { createSupabaseAdminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
import { isAuthorizedCron } from "@/server/cron";
import { logger } from "@/server/logger";

/** Löscht Daten nach Ablauf der konfigurierten Aufbewahrungsfristen (Löschkonzept). */
export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!isAdminClientConfigured()) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  const { data, error } = await createSupabaseAdminClient().rpc("purge_expired_data");
  if (error) {
    logger.error("cron_retention_failed", { code: error.code });
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
  logger.info("cron_retention_done", data as Record<string, number>);
  return NextResponse.json({ ok: true, result: data });
}
