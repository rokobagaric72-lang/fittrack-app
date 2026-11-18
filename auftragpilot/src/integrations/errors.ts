import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { logger } from "@/server/logger";

/**
 * Protokolliert einen Integrationsfehler am Integrationsdatensatz und
 * benachrichtigt die Inhaber (max. eine Benachrichtigung pro Stunde und Integration).
 */
export async function recordIntegrationError(workspaceId: string, integrationId: string | null, message: string) {
  try {
    const admin = createSupabaseAdminClient();
    const safeMessage = message.slice(0, 480);
    if (integrationId) {
      await admin
        .from("integrations")
        .update({ status: "error", last_error_at: new Date().toISOString(), last_error_message: safeMessage })
        .eq("id", integrationId);
    }
    const { data: owners } = await admin
      .from("workspace_members")
      .select("user_id")
      .eq("workspace_id", workspaceId)
      .eq("role", "owner");
    const hourBucket = new Date().toISOString().slice(0, 13);
    if (owners?.length) {
      await admin.from("notifications").upsert(
        owners.map((o) => ({
          workspace_id: workspaceId,
          user_id: o.user_id,
          type: "integration_error",
          title: "Fehler bei einer Integration",
          body: safeMessage,
          link: "/einstellungen/integrationen",
          dedupe_key: `integration-error:${integrationId ?? "general"}:${hourBucket}`,
        })),
        { onConflict: "user_id,dedupe_key", ignoreDuplicates: true },
      );
    }
  } catch {
    logger.error("record_integration_error_failed", { workspace: workspaceId });
  }
}
