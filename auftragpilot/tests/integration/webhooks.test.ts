import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { signPayload, SIGNATURE_HEADER } from "@/integrations/telephony/signature";
import { encryptSecret } from "@/server/crypto";
import { handleTelephonyWebhook } from "@/server/services/telephony-webhook";
import { adminClient, createTestUser, createWorkspaceFor, deleteTestUsers, hasSupabase, type TestUser } from "./helpers";

const SECRET = "whsec_integration_test_secret";
const hasKey = Boolean(process.env.APP_ENCRYPTION_KEY);

function event(overrides: Record<string, unknown> = {}, call: Record<string, unknown> = {}) {
  return {
    event_id: `evt-${randomUUID()}`,
    type: "call.completed",
    call: {
      external_id: `ext-${randomUUID()}`,
      direction: "inbound",
      started_at: new Date().toISOString(),
      duration_seconds: 120,
      caller_name: "Wolfgang Webhook",
      caller_phone: "+49 30 7777777",
      summary: "Mein Name ist Wolfgang Webhook. Die Heizung ist ausgefallen. Adresse: Ringstraße 4, 10115 Berlin.",
      transcript_consent: false,
      ...call,
    },
    ...overrides,
  };
}

function headersFor(body: string, secret = SECRET) {
  return new Headers({ "content-type": "application/json", [SIGNATURE_HEADER]: signPayload(secret, body) });
}

describe.skipIf(!hasSupabase || !hasKey)("Telefonie-Webhook", () => {
  const admin = adminClient();
  let owner: TestUser;
  let other: TestUser;
  let ws: string;
  let wsOther: string;
  let integrationId: string;

  beforeAll(async () => {
    owner = await createTestUser("webhook");
    other = await createTestUser("webhook-other");
    ws = await createWorkspaceFor(owner, "Webhook Betrieb");
    wsOther = await createWorkspaceFor(other, "Anderer Betrieb");
    const { data: integ } = await admin.from("integrations").select("id").eq("workspace_id", ws).eq("kind", "telephony").single();
    integrationId = integ!.id;
    await admin.from("integrations").update({ provider: "generic", status: "configured" }).eq("id", integrationId);
    await admin.from("integration_secrets").insert({
      integration_id: integrationId, workspace_id: ws, webhook_secret_encrypted: encryptSecret(SECRET),
    });
  });

  afterAll(async () => {
    await deleteTestUsers([owner, other], [ws, wsOther]);
  });

  it("verarbeitet ein gültig signiertes Ereignis: Anruf, Lead, Auswertung, Status „verbunden“", async () => {
    const body = JSON.stringify(event());
    const res = await handleTelephonyWebhook(admin, integrationId, body, headersFor(body));
    expect(res.status).toBe(200);
    expect(res.body.call_id).toBeTruthy();
    const { data: call } = await admin.from("calls").select("*, lead:leads(name, source, needs_review, street)").eq("id", res.body.call_id!).single();
    expect(call?.workspace_id).toBe(ws);
    expect(call?.source).toBe("provider");
    expect(call?.ai_extraction).toBeTruthy();
    expect(call?.lead?.name).toBe("Wolfgang Webhook");
    expect(call?.lead?.source).toBe("phone");
    expect(call?.lead?.needs_review).toBe(true);
    expect(call?.lead?.street).toBe("Ringstraße 4");
    const { data: integ } = await admin.from("integrations").select("status, last_event_at").eq("id", integrationId).single();
    expect(integ?.status).toBe("connected");
    // Benachrichtigung für Mitglieder des Betriebs
    const { data: notes } = await owner.client.from("notifications").select("type").eq("workspace_id", ws);
    expect(notes?.some((n) => n.type === "new_inquiry")).toBe(true);
  });

  it("ist idempotent: dasselbe Ereignis wird nur einmal verarbeitet", async () => {
    const body = JSON.stringify(event());
    const first = await handleTelephonyWebhook(admin, integrationId, body, headersFor(body));
    const second = await handleTelephonyWebhook(admin, integrationId, body, headersFor(body));
    expect(first.status).toBe(200);
    expect(second).toEqual({ status: 200, body: { ok: true, duplicate: true } });
    const parsed = JSON.parse(body);
    const { count } = await admin.from("calls").select("id", { count: "exact", head: true }).eq("external_call_id", parsed.call.external_id);
    expect(count).toBe(1);
  });

  it("lehnt ungültige Signaturen ab und protokolliert sie", async () => {
    const body = JSON.stringify(event());
    const res = await handleTelephonyWebhook(admin, integrationId, body, headersFor(body, "falsches-secret"));
    expect(res.status).toBe(401);
    const { data } = await admin.from("webhook_events").select("status").eq("integration_id", integrationId).eq("status", "rejected");
    expect((data ?? []).length).toBeGreaterThan(0);
  });

  it("lehnt Ereignisse ohne Signatur ab", async () => {
    const body = JSON.stringify(event());
    const res = await handleTelephonyWebhook(admin, integrationId, body, new Headers());
    expect(res.status).toBe(401);
  });

  it("lehnt ungültige Payloads ab (Schema-Validierung)", async () => {
    const body = JSON.stringify({ event_id: "x", type: "unbekannt" });
    const res = await handleTelephonyWebhook(admin, integrationId, body, headersFor(body));
    expect(res.status).toBe(400);
  });

  it("antwortet bei unbekannter oder fremder Integration mit 404", async () => {
    const body = JSON.stringify(event());
    expect((await handleTelephonyWebhook(admin, randomUUID(), body, headersFor(body))).status).toBe(404);
    expect((await handleTelephonyWebhook(admin, "kein-uuid", body, headersFor(body))).status).toBe(404);
    const { data: otherInteg } = await admin.from("integrations").select("id").eq("workspace_id", wsOther).eq("kind", "telephony").single();
    expect((await handleTelephonyWebhook(admin, otherInteg!.id, body, headersFor(body))).status).toBe(404);
  });

  it("legt bei verpassten Anrufen eine Rückrufaufgabe an", async () => {
    const body = JSON.stringify(event({ type: "call.missed" }, { summary: null, duration_seconds: 0, caller_name: null }));
    const res = await handleTelephonyWebhook(admin, integrationId, body, headersFor(body));
    expect(res.status).toBe(200);
    const { data: cb } = await admin.from("callback_tasks").select("title, priority, status").eq("call_id", res.body.call_id!).single();
    expect(cb).toMatchObject({ title: "Verpassten Anruf zurückrufen", status: "open" });
  });

  it("verwirft Transkripte ohne Einwilligung bzw. bei deaktivierter Funktion (Datenminimierung)", async () => {
    const body = JSON.stringify(event({}, { transcript: "Wortprotokoll …", transcript_consent: true }));
    const res = await handleTelephonyWebhook(admin, integrationId, body, headersFor(body));
    const { data: call } = await admin.from("calls").select("transcript").eq("id", res.body.call_id!).single();
    expect(call?.transcript).toBeNull(); // record_transcripts ist standardmäßig aus
  });

  it("Anrufe aus dem Webhook sind für andere Betriebe unsichtbar", async () => {
    const { data } = await other.client.from("calls").select("id").eq("workspace_id", ws);
    expect(data).toEqual([]);
  });
});
