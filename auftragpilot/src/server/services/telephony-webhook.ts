import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { getTelephonyProvider } from "@/integrations/telephony/providers";
import type { CallEvent } from "@/integrations/telephony/types";
import { recordIntegrationError } from "@/integrations/errors";
import { decryptSecret, sha256Hex } from "@/server/crypto";
import { logger } from "@/server/logger";
import { extractAndStoreForCall, leadFromExtraction } from "@/server/services/extraction";
import { notifyNewInquiryByEmail, notifyUrgentByEmail } from "@/integrations/email/notify";

type Admin = SupabaseClient<Database>;

export type WebhookOutcome = {
  status: number;
  body: { ok: boolean; duplicate?: boolean; call_id?: string; error?: string };
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Verarbeitet ein eingehendes Telefonie-Ereignis.
 * Reihenfolge: Integration laden → Signatur prüfen → Schema prüfen →
 * Idempotenz (webhook_events) → Anruf speichern → Auswertung → Folgeaktionen.
 */
export async function handleTelephonyWebhook(
  admin: Admin,
  integrationId: string,
  rawBody: string,
  headers: Headers,
): Promise<WebhookOutcome> {
  if (!UUID.test(integrationId)) return { status: 404, body: { ok: false, error: "not_found" } };

  const { data: integration } = await admin
    .from("integrations")
    .select("id, workspace_id, kind, provider, status")
    .eq("id", integrationId)
    .eq("kind", "telephony")
    .maybeSingle();
  const provider = integration ? getTelephonyProvider(integration.provider) : null;
  if (!integration || !provider || integration.status === "not_connected") {
    return { status: 404, body: { ok: false, error: "not_found" } };
  }

  const { data: secretRow } = await admin
    .from("integration_secrets")
    .select("webhook_secret_encrypted")
    .eq("integration_id", integration.id)
    .maybeSingle();
  if (!secretRow?.webhook_secret_encrypted) return { status: 404, body: { ok: false, error: "not_found" } };

  const secret = decryptSecret(secretRow.webhook_secret_encrypted);
  const verified = provider.verify(rawBody, headers, secret);
  if (!verified.ok) {
    logger.warn("telephony_webhook_rejected", { integration: integration.id, reason: verified.reason });
    await admin.from("webhook_events").upsert(
      {
        workspace_id: integration.workspace_id,
        integration_id: integration.id,
        source: "telephony",
        provider: provider.id,
        event_id: `rejected:${sha256Hex(rawBody).slice(0, 32)}`,
        status: "rejected",
        error_message: `Signaturprüfung fehlgeschlagen (${verified.reason})`,
        payload_sha256: sha256Hex(rawBody),
      },
      { onConflict: "source,provider,event_id", ignoreDuplicates: true },
    );
    return { status: 401, body: { ok: false, error: "invalid_signature" } };
  }

  let event: CallEvent;
  try {
    event = provider.parse(JSON.parse(rawBody));
  } catch {
    await recordIntegrationError(integration.workspace_id, integration.id, "Ungültiges Anrufereignis empfangen (Schema-Prüfung fehlgeschlagen).");
    return { status: 400, body: { ok: false, error: "invalid_payload" } };
  }

  // Idempotenz: Ereignis-ID pro Integration nur einmal verarbeiten
  const eventKey = `${integration.id}:${event.event_id}`;
  const { data: inserted, error: insertErr } = await admin
    .from("webhook_events")
    .insert({
      workspace_id: integration.workspace_id,
      integration_id: integration.id,
      source: "telephony",
      provider: provider.id,
      event_id: eventKey,
      event_type: event.type,
      payload_sha256: sha256Hex(rawBody),
    })
    .select("id")
    .single();

  let webhookEventId: string;
  if (insertErr?.code === "23505") {
    const { data: existing } = await admin
      .from("webhook_events")
      .select("id, status, attempts")
      .eq("source", "telephony")
      .eq("provider", provider.id)
      .eq("event_id", eventKey)
      .single();
    if (!existing || existing.status === "processed" || existing.status === "received") {
      return { status: 200, body: { ok: true, duplicate: true } };
    }
    webhookEventId = existing.id;
    await admin.from("webhook_events").update({ status: "received", attempts: existing.attempts + 1, error_message: null }).eq("id", existing.id);
  } else if (insertErr || !inserted) {
    throw insertErr ?? new Error("webhook_event_insert_failed");
  } else {
    webhookEventId = inserted.id;
  }

  try {
    const callId = await processCallEvent(admin, integration.workspace_id, provider.id, provider.isDemo, event);
    await admin.from("webhook_events").update({ status: "processed", processed_at: new Date().toISOString() }).eq("id", webhookEventId);
    await admin
      .from("integrations")
      .update({
        status: provider.isDemo ? "demo" : "connected",
        last_event_at: new Date().toISOString(),
        last_error_message: null,
      })
      .eq("id", integration.id);
    return { status: 200, body: { ok: true, call_id: callId } };
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 200) : "Verarbeitung fehlgeschlagen";
    await admin.from("webhook_events").update({ status: "failed", error_message: message }).eq("id", webhookEventId);
    await recordIntegrationError(integration.workspace_id, integration.id, `Anrufereignis konnte nicht verarbeitet werden: ${message}`);
    return { status: 500, body: { ok: false, error: "processing_failed" } };
  }
}

async function processCallEvent(
  admin: Admin,
  workspaceId: string,
  providerId: string,
  isDemo: boolean,
  event: CallEvent,
): Promise<string> {
  const { data: settings } = await admin
    .from("assistant_settings")
    .select("record_transcripts, notify_on_emergency")
    .eq("workspace_id", workspaceId)
    .single();

  // Datenminimierung: Transkript nur bei aktivierter Funktion UND dokumentierter Einwilligung
  const keepTranscript = Boolean(settings?.record_transcripts && event.call.transcript_consent && event.call.transcript);
  const outcome = event.type === "call.missed" ? "missed" : event.type === "voicemail.received" ? "voicemail" : "answered";

  const { data: call, error } = await admin
    .from("calls")
    .insert({
      workspace_id: workspaceId,
      direction: event.call.direction,
      caller_name: event.call.caller_name ?? null,
      caller_phone: event.call.caller_phone ?? null,
      started_at: event.call.started_at,
      duration_seconds: event.call.duration_seconds,
      outcome,
      status: outcome === "answered" ? "new" : "callback_required",
      summary: event.call.summary ?? null,
      transcript: keepTranscript ? event.call.transcript : null,
      transcript_consent: keepTranscript,
      source: isDemo ? "demo" : "provider",
      provider: providerId,
      external_call_id: event.call.external_id,
      is_demo: isDemo,
    })
    .select("id, summary, transcript, caller_phone, caller_name")
    .single();
  if (error?.code === "23505") {
    // Gleicher Anruf über anderes Ereignis bereits gespeichert
    const { data: existing } = await admin
      .from("calls")
      .select("id")
      .eq("workspace_id", workspaceId)
      .eq("provider", providerId)
      .eq("external_call_id", event.call.external_id)
      .single();
    return existing!.id;
  }
  if (error || !call) throw new Error(`call_insert_failed:${error?.code}`);

  // Auswertung (regelbasiert oder LLM) – nur Vorschlag, menschliche Prüfung bleibt Pflicht
  const extraction = await extractAndStoreForCall(admin, workspaceId, call);

  let leadId: string | null = null;
  if (extraction || call.caller_phone) {
    const fields = extraction
      ? leadFromExtraction(extraction, { name: call.caller_name, phone: call.caller_phone })
      : { name: call.caller_name ?? call.caller_phone ?? "Unbekannter Anrufer", phone: call.caller_phone, needs_review: true, uncertain_fields: call.caller_name ? [] : ["name"] };
    const { data: lead } = await admin
      .from("leads")
      .insert({ ...fields, workspace_id: workspaceId, source: "phone", needs_review: true, is_demo: isDemo })
      .select("id, urgency")
      .single();
    if (lead) {
      leadId = lead.id;
      await admin.from("calls").update({ lead_id: lead.id }).eq("id", call.id);
      if (["emergency", "high"].includes(lead.urgency) && settings?.notify_on_emergency) {
        await notifyUrgentByEmail(workspaceId, lead.id);
      } else if (!isDemo) {
        await notifyNewInquiryByEmail(workspaceId, lead.id);
      }
    }
  }

  if (outcome !== "answered" && call.caller_phone) {
    await admin.from("callback_tasks").insert({
      workspace_id: workspaceId,
      lead_id: leadId,
      call_id: call.id,
      title: outcome === "missed" ? "Verpassten Anruf zurückrufen" : "Mailbox-Nachricht zurückrufen",
      contact_name: call.caller_name,
      phone: call.caller_phone,
      due_at: new Date(Date.now() + 30 * 60_000).toISOString(),
      priority: extraction?.urgency === "emergency" ? "emergency" : "high",
      is_demo: isDemo,
    });
  }

  const { sendEvent } = await import("@/integrations/n8n/dispatch");
  await sendEvent(workspaceId, "call.received", { call_id: call.id, lead_id: leadId, outcome }).catch(() => undefined);
  return call.id;
}
