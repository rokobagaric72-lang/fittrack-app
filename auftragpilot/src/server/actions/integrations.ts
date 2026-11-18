"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { publicEnv } from "@/lib/env";
import { createSupabaseAdminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
import { signPayload, SIGNATURE_HEADER } from "@/integrations/telephony/signature";
import { TELEPHONY_PROVIDER_IDS } from "@/integrations/telephony/types";
import { sendEvent } from "@/integrations/n8n/dispatch";
import { actionContext, type WorkspaceContext } from "@/server/auth/context";
import { audit } from "@/server/audit";
import { decryptSecret, encryptSecret, isEncryptionConfigured, randomToken } from "@/server/crypto";
import { UserFacingError, parseInput, runAction, throwDb } from "@/server/errors";
import { enforceRateLimit } from "@/server/request";
import { assistantSchema, n8nSchema, parseKeywords } from "@/validation/assistant";

function requireInfrastructure() {
  if (!isAdminClientConfigured()) throw new UserFacingError("SUPABASE_SERVICE_ROLE_KEY ist nicht konfiguriert.");
  if (!isEncryptionConfigured()) throw new UserFacingError("APP_ENCRYPTION_KEY ist nicht konfiguriert – Secrets können nicht sicher gespeichert werden.");
}

async function getIntegration(ctx: WorkspaceContext, kind: "telephony" | "n8n") {
  const admin = createSupabaseAdminClient();
  const { data } = await admin.from("integrations").select("*").eq("workspace_id", ctx.workspace.id).eq("kind", kind).single();
  if (!data) throw new UserFacingError("Integration nicht gefunden.");
  return { admin, integration: data };
}

async function storeNewSecret(ctx: WorkspaceContext, integrationId: string) {
  const admin = createSupabaseAdminClient();
  const secret = `whsec_${randomToken(32)}`;
  const { error } = await admin.from("integration_secrets").upsert({
    integration_id: integrationId,
    workspace_id: ctx.workspace.id,
    webhook_secret_encrypted: encryptSecret(secret),
    updated_at: new Date().toISOString(),
  });
  if (error) throwDb(error);
  return secret;
}

export type SecretReveal = { secret: string; webhookUrl: string };

const providerInput = z.object({ provider: z.enum(TELEPHONY_PROVIDER_IDS) });

/** Richtet die Telefonie-Integration ein. Das Secret wird genau einmal angezeigt. */
export async function configureTelephonyAction(input: unknown): Promise<ActionResult<SecretReveal>> {
  return runAction<SecretReveal>(async () => {
    const ctx = await actionContext("integrations.manage");
    requireInfrastructure();
    const { provider } = parseInput(providerInput, input);
    const { admin, integration } = await getIntegration(ctx, "telephony");
    const secret = await storeNewSecret(ctx, integration.id);
    const { error } = await admin
      .from("integrations")
      .update({
        provider,
        // „verbunden“ erst nach dem ersten gültig signierten Ereignis
        status: provider === "demo" ? "demo" : "configured",
        secret_hint: secret.slice(-4),
        config: { provider },
        last_error_message: null,
        last_error_at: null,
      })
      .eq("id", integration.id);
    if (error) throwDb(error);
    await audit(ctx, "integration.telephony.configured", "integration", integration.id, { provider });
    revalidatePath("/assistent");
    return { ok: true, data: { secret, webhookUrl: `${publicEnv.appUrl}/api/webhooks/telephony/${integration.id}` } };
  });
}

export async function rotateTelephonySecretAction(): Promise<ActionResult<SecretReveal>> {
  return runAction<SecretReveal>(async () => {
    const ctx = await actionContext("integrations.manage");
    requireInfrastructure();
    await enforceRateLimit("rotate-secret", 10, 60 * 60_000, ctx.workspace.id);
    const { admin, integration } = await getIntegration(ctx, "telephony");
    if (integration.status === "not_connected") throw new UserFacingError("Integration ist nicht eingerichtet.");
    const secret = await storeNewSecret(ctx, integration.id);
    await admin.from("integrations").update({ secret_hint: secret.slice(-4) }).eq("id", integration.id);
    await audit(ctx, "integration.telephony.secret_rotated", "integration", integration.id);
    revalidatePath("/assistent");
    return { ok: true, data: { secret, webhookUrl: `${publicEnv.appUrl}/api/webhooks/telephony/${integration.id}` } };
  });
}

export async function disconnectTelephonyAction(): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("integrations.manage");
    requireInfrastructure();
    const { admin, integration } = await getIntegration(ctx, "telephony");
    await admin.from("integration_secrets").delete().eq("integration_id", integration.id);
    await admin
      .from("integrations")
      .update({ status: "not_connected", provider: "none", secret_hint: null, config: {} })
      .eq("id", integration.id);
    await ctx.supabase.from("assistant_settings").update({ mode: "off" }).eq("workspace_id", ctx.workspace.id);
    await audit(ctx, "integration.telephony.disconnected", "integration", integration.id);
    revalidatePath("/assistent");
    return { ok: true, message: "Telefonie-Integration getrennt." };
  });
}

const DEMO_SCENARIOS = {
  emergency: {
    type: "call.completed" as const,
    duration_seconds: 142,
    caller_name: "Demo-Anrufer Notfall",
    caller_phone: "+49 30 23125099",
    summary:
      "Demo: Mein Name ist Max Demo. Bei uns ist ein Rohrbruch im Keller, das Wasser läuft aus. Adresse: Beispielstraße 7, 10115 Berlin. Bitte dringend zurückrufen.",
  },
  normal: {
    type: "call.completed" as const,
    duration_seconds: 95,
    caller_name: "Demo-Anruferin Wartung",
    caller_phone: "+49 30 23125098",
    summary:
      "Demo: Ich heiße Erika Demo und hätte gern einen Termin für die jährliche Wartung unserer Gastherme. Adresse: Musterweg 3, 14467 Potsdam. Keine Eile.",
  },
  missed: { type: "call.missed" as const, duration_seconds: 0, caller_name: null, caller_phone: "+49 30 23125097", summary: null },
};

const scenarioInput = z.object({ scenario: z.enum(["emergency", "normal", "missed"]) });

/**
 * Sendet ein signiertes Demo-Anrufereignis über HTTP an den eigenen
 * Webhook-Endpunkt – testet Signaturprüfung, Idempotenz und Verarbeitung.
 */
export async function sendDemoCallAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("integrations.manage");
    requireInfrastructure();
    await enforceRateLimit("demo-call", 20, 60 * 60_000, ctx.workspace.id);
    const { scenario } = parseInput(scenarioInput, input);
    const { admin, integration } = await getIntegration(ctx, "telephony");
    if (integration.provider !== "demo") throw new UserFacingError("Testanrufe sind nur im Demo-Modus verfügbar.");
    const { data: secretRow } = await admin
      .from("integration_secrets").select("webhook_secret_encrypted").eq("integration_id", integration.id).single();
    if (!secretRow?.webhook_secret_encrypted) throw new UserFacingError("Kein Secret hinterlegt.");
    const s = DEMO_SCENARIOS[scenario];
    const body = JSON.stringify({
      event_id: `demo-${crypto.randomUUID()}`,
      type: s.type,
      call: {
        external_id: `demo-call-${crypto.randomUUID()}`,
        direction: "inbound",
        started_at: new Date().toISOString(),
        duration_seconds: s.duration_seconds,
        caller_name: s.caller_name,
        caller_phone: s.caller_phone,
        summary: s.summary,
        transcript_consent: false,
      },
    });
    const url = `${publicEnv.appUrl}/api/webhooks/telephony/${integration.id}`;
    let res: Response;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          [SIGNATURE_HEADER]: signPayload(decryptSecret(secretRow.webhook_secret_encrypted), body),
        },
        body,
        signal: AbortSignal.timeout(30_000),
      });
    } catch {
      throw new UserFacingError(`Webhook-Endpunkt nicht erreichbar (${url}). Prüfen Sie NEXT_PUBLIC_APP_URL.`);
    }
    if (!res.ok) throw new UserFacingError(`Webhook antwortete mit Status ${res.status}.`);
    revalidatePath("/anrufe");
    revalidatePath("/assistent");
    return { ok: true, message: "Demo-Anruf verarbeitet. Er erscheint unter „Anrufe“ (als Demo markiert)." };
  });
}

export async function saveAssistantSettingsAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("assistant.manage");
    const data = parseInput(assistantSchema, input);
    const { data: telephony } = await ctx.supabase
      .from("integrations").select("status, provider").eq("workspace_id", ctx.workspace.id).eq("kind", "telephony").single();
    if (data.mode === "live" && telephony?.status !== "connected") {
      throw new UserFacingError("Live-Betrieb ist erst möglich, wenn ein Telefonieanbieter verbunden und getestet ist.", {
        mode: ["Kein verbundener Telefonieanbieter."],
      });
    }
    if (data.mode === "demo" && telephony?.provider !== "demo") {
      throw new UserFacingError("Bitte zuerst die Telefonie im Demo-Modus einrichten.", { mode: ["Demo-Telefonie nicht eingerichtet."] });
    }
    const { error } = await ctx.supabase
      .from("assistant_settings")
      .update({
        business_name: data.businessName,
        greeting: data.greeting,
        ai_disclosure: data.aiDisclosure,
        language: data.language,
        behavior: data.behavior || null,
        emergency_rules: data.emergencyRules || null,
        emergency_keywords: parseKeywords(data.emergencyKeywords),
        faqs: data.faqs.map((f) => ({ question: f.question, answer: f.answer })),
        escalation_phone: data.escalationPhone || null,
        notify_on_emergency: data.notifyOnEmergency,
        record_transcripts: data.recordTranscripts,
        mode: data.mode,
        updated_by: ctx.user.id,
      })
      .eq("workspace_id", ctx.workspace.id);
    if (error) throwDb(error);
    await audit(ctx, "assistant.settings_updated", "workspace", ctx.workspace.id, {
      mode: data.mode,
      record_transcripts: data.recordTranscripts,
    });
    revalidatePath("/assistent");
    return { ok: true, message: "Einstellungen gespeichert." };
  });
}

// -----------------------------------------------------------------------------
// n8n
// -----------------------------------------------------------------------------
export async function configureN8nAction(input: unknown): Promise<ActionResult<{ secret: string }>> {
  return runAction<{ secret: string }>(async () => {
    const ctx = await actionContext("integrations.manage");
    requireInfrastructure();
    const data = parseInput(n8nSchema, input);
    const { admin, integration } = await getIntegration(ctx, "n8n");
    const secret = await storeNewSecret(ctx, integration.id);
    const { error } = await admin
      .from("integrations")
      .update({
        provider: "n8n",
        status: "configured",
        config: { webhook_url: data.webhookUrl, events: data.events },
        secret_hint: secret.slice(-4),
        last_error_message: null,
      })
      .eq("id", integration.id);
    if (error) throwDb(error);
    await audit(ctx, "integration.n8n.configured", "integration", integration.id);
    revalidatePath("/einstellungen/integrationen");
    return { ok: true, data: { secret } };
  });
}

export async function testN8nAction(): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("integrations.manage");
    requireInfrastructure();
    await enforceRateLimit("n8n-test", 20, 60 * 60_000, ctx.workspace.id);
    const result = await sendEvent(ctx.workspace.id, "integration.test", { message: "Testereignis von AuftragPilot AI" }, { force: true });
    revalidatePath("/einstellungen/integrationen");
    if (!result.ok) throw new UserFacingError(`Test fehlgeschlagen: ${result.error === "not_configured" ? "nicht konfiguriert" : result.error}`);
    return { ok: true, message: "Testereignis erfolgreich zugestellt – n8n ist verbunden." };
  });
}

export async function disconnectN8nAction(): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("integrations.manage");
    requireInfrastructure();
    const { admin, integration } = await getIntegration(ctx, "n8n");
    await admin.from("integration_secrets").delete().eq("integration_id", integration.id);
    await admin.from("integrations").update({ status: "not_connected", provider: "none", config: {}, secret_hint: null }).eq("id", integration.id);
    await audit(ctx, "integration.n8n.disconnected", "integration", integration.id);
    revalidatePath("/einstellungen/integrationen");
    return { ok: true, message: "n8n getrennt." };
  });
}
