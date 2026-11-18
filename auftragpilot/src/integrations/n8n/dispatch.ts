import "server-only";
import { after } from "next/server";
import { createSupabaseAdminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
import { decryptSecret, hmacSha256Hex, isEncryptionConfigured } from "@/server/crypto";
import { logger } from "@/server/logger";
import { recordIntegrationError } from "@/integrations/errors";

export const N8N_EVENTS = [
  "lead.created",
  "lead.status_changed",
  "call.received",
  "callback.created",
  "appointment.confirmed",
  "integration.test",
] as const;
export type N8nEvent = (typeof N8N_EVENTS)[number];

/**
 * Sendet ein Ereignis an den konfigurierten n8n-Webhook des Workspaces.
 * Datenminimierung: Es werden nur IDs und Statuswerte übertragen – n8n kann
 * Details bei Bedarf über eine eigene, abgesicherte Schnittstelle nachladen.
 * Läuft nach Abschluss der Antwort (after), blockiert also keine Nutzeraktion.
 */
export async function dispatchWorkspaceEvent(
  workspaceId: string,
  event: N8nEvent,
  data: Record<string, string | number | boolean | null>,
) {
  if (!isAdminClientConfigured()) return;
  try {
    after(() => sendEvent(workspaceId, event, data));
  } catch {
    // außerhalb eines Request-Kontexts (z. B. Tests) direkt senden
    await sendEvent(workspaceId, event, data);
  }
}

export async function sendEvent(
  workspaceId: string,
  event: N8nEvent,
  data: Record<string, string | number | boolean | null>,
  options: { force?: boolean } = {},
): Promise<{ ok: boolean; status?: number; error?: string }> {
  const admin = createSupabaseAdminClient();
  const { data: integration } = await admin
    .from("integrations")
    .select("id, status, config")
    .eq("workspace_id", workspaceId)
    .eq("kind", "n8n")
    .maybeSingle();
  if (!integration) return { ok: false, error: "not_configured" };
  const config = (integration.config ?? {}) as { webhook_url?: string; events?: string[] };
  const active = ["configured", "connected", "error"].includes(integration.status);
  if (!config.webhook_url || (!active && !options.force)) return { ok: false, error: "not_configured" };
  if (!options.force && config.events && !config.events.includes(event)) return { ok: false, error: "event_disabled" };

  const body = JSON.stringify({
    id: crypto.randomUUID(),
    type: event,
    workspace_id: workspaceId,
    occurred_at: new Date().toISOString(),
    data,
  });
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const headers: Record<string, string> = {
    "content-type": "application/json",
    "user-agent": "AuftragPilot-Webhook/1.0",
    "x-auftragpilot-event": event,
    "x-auftragpilot-timestamp": timestamp,
  };

  const { data: secretRow } = await admin
    .from("integration_secrets")
    .select("webhook_secret_encrypted")
    .eq("integration_id", integration.id)
    .maybeSingle();
  if (secretRow?.webhook_secret_encrypted && isEncryptionConfigured()) {
    const secret = decryptSecret(secretRow.webhook_secret_encrypted);
    headers["x-auftragpilot-signature"] = `v1=${hmacSha256Hex(secret, `${timestamp}.${body}`)}`;
  }

  try {
    const res = await fetch(config.webhook_url, {
      method: "POST",
      headers,
      body,
      signal: AbortSignal.timeout(8000),
      redirect: "error",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await admin
      .from("integrations")
      .update({ status: "connected", last_event_at: new Date().toISOString(), last_error_message: null })
      .eq("id", integration.id);
    return { ok: true, status: res.status };
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 200) : "unbekannter Fehler";
    logger.warn("n8n_dispatch_failed", { event, workspace: workspaceId });
    await recordIntegrationError(workspaceId, integration.id, `n8n-Webhook fehlgeschlagen (${event}): ${message}`);
    return { ok: false, error: message };
  }
}
