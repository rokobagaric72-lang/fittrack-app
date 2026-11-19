import { NextResponse } from "next/server";
import { createSupabaseAdminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
import { notifyCallbacksDueByEmail } from "@/integrations/email/notify";
import { isAuthorizedCron } from "@/server/cron";
import { logger } from "@/server/logger";

/** Erzeugt Erinnerungen für fällige Rückrufe, Angebots-Nachfassaktionen und Termine. */
export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!isAdminClientConfigured()) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  const admin = createSupabaseAdminClient();
  const startedAt = new Date().toISOString();
  const { data, error } = await admin.rpc("run_due_reminders");
  if (error) {
    logger.error("cron_reminders_failed", { code: error.code });
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
  // E-Mail nur an Nutzer mit Zustimmung (Prüfung in notifyCallbacksDueByEmail)
  const { data: fresh } = await admin.from("notifications").select("workspace_id, user_id").eq("type", "callback_due").gte("created_at", startedAt);
  const grouped = new Map<string, Map<string, number>>();
  for (const n of fresh ?? []) {
    const ws = grouped.get(n.workspace_id) ?? new Map<string, number>();
    ws.set(n.user_id, (ws.get(n.user_id) ?? 0) + 1);
    grouped.set(n.workspace_id, ws);
  }
  for (const [ws, users] of grouped) {
    for (const [userId, count] of users) await notifyCallbacksDueByEmail(ws, [userId], count);
  }
  logger.info("cron_reminders_done", data as Record<string, number>);
  return NextResponse.json({ ok: true, result: data });
}
