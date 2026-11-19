import Stripe from "stripe";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { handleStripeWebhook } from "@/server/services/stripe-webhook";
import { adminClient, createTestUser, createWorkspaceFor, deleteTestUsers, hasSupabase, type TestUser } from "./helpers";

const WEBHOOK_SECRET = "whsec_stripe_test";
const stripe = new Stripe("sk_test_dummy_key_for_signature_tests");

function subscriptionEvent(workspaceId: string, opts: { id?: string; livemode?: boolean; status?: string; customer?: string } = {}) {
  return {
    id: opts.id ?? `evt_${crypto.randomUUID().replace(/-/g, "")}`,
    object: "event",
    type: "customer.subscription.updated",
    livemode: opts.livemode ?? false,
    created: Math.floor(Date.now() / 1000),
    data: {
      object: {
        id: "sub_test_123",
        object: "subscription",
        customer: opts.customer ?? "cus_test_123",
        status: opts.status ?? "active",
        livemode: opts.livemode ?? false,
        cancel_at_period_end: false,
        trial_end: null,
        metadata: { workspace_id: workspaceId },
        items: { object: "list", data: [{ id: "si_1", price: { id: "price_professional_test" }, current_period_end: Math.floor(Date.now() / 1000) + 30 * 86400 }] },
      },
    },
  };
}

function signed(event: object, secret = WEBHOOK_SECRET) {
  const payload = JSON.stringify(event);
  return { payload, header: stripe.webhooks.generateTestHeaderString({ payload, secret }) };
}

describe.skipIf(!hasSupabase)("Stripe-Webhook", () => {
  const admin = adminClient();
  const deps = () => ({ admin, stripe, webhookSecret: WEBHOOK_SECRET, allowLive: false });
  let owner: TestUser;
  let ws: string;

  beforeAll(async () => {
    process.env.STRIPE_PRICE_PROFESSIONAL = "price_professional_test";
    owner = await createTestUser("stripe");
    ws = await createWorkspaceFor(owner, "Stripe Betrieb");
  });
  afterAll(async () => {
    delete process.env.STRIPE_PRICE_PROFESSIONAL;
    await deleteTestUsers([owner], [ws]);
  });

  it("synchronisiert Abo-Status und Tarif aus einem signierten Ereignis", async () => {
    const { payload, header } = signed(subscriptionEvent(ws));
    const res = await handleStripeWebhook(deps(), payload, header);
    expect(res.status).toBe(200);
    const { data } = await owner.client.from("subscriptions").select("plan, status, stripe_subscription_id, livemode, current_period_end").eq("workspace_id", ws).single();
    expect(data).toMatchObject({ plan: "professional", status: "active", stripe_subscription_id: "sub_test_123", livemode: false });
    expect(data?.current_period_end).toBeTruthy();
  });

  it("lehnt ungültige Signaturen ab", async () => {
    const { payload } = signed(subscriptionEvent(ws));
    const bad = signed(subscriptionEvent(ws), "whsec_falsch");
    expect((await handleStripeWebhook(deps(), payload, bad.header)).status).toBe(400);
    expect((await handleStripeWebhook(deps(), payload, null)).status).toBe(400);
  });

  it("verarbeitet Ereignisse idempotent", async () => {
    const event = subscriptionEvent(ws, { status: "past_due" });
    const { payload, header } = signed(event);
    expect((await handleStripeWebhook(deps(), payload, header)).body).toEqual({ ok: true });
    expect((await handleStripeWebhook(deps(), payload, header)).body).toEqual({ ok: true, duplicate: true });
  });

  it("ignoriert Live-Ereignisse ohne ausdrückliche Live-Freigabe", async () => {
    const { payload, header } = signed(subscriptionEvent(ws, { livemode: true, status: "canceled" }));
    const res = await handleStripeWebhook(deps(), payload, header);
    expect(res.body).toMatchObject({ ignored: "live_mode_not_allowed" });
    const { data } = await admin.from("subscriptions").select("status").eq("workspace_id", ws).single();
    expect(data?.status).not.toBe("canceled");
  });

  it("protokolliert unbekannte Workspaces als fehlgeschlagen (Retry durch Stripe)", async () => {
    const event = subscriptionEvent("00000000-0000-0000-0000-000000000000", { customer: "cus_unknown" });
    const { payload, header } = signed(event);
    const res = await handleStripeWebhook(deps(), payload, header);
    expect(res.status).toBe(500);
    const { data } = await admin.from("webhook_events").select("status").eq("event_id", event.id).single();
    expect(data?.status).toBe("failed");
  });
});
