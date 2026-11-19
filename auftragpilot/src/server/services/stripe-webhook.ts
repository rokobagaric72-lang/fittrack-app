import "server-only";
import type Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { planForPrice } from "@/integrations/stripe/config";
import { logger } from "@/server/logger";

type Admin = SupabaseClient<Database>;
type SubStatus = Database["public"]["Tables"]["subscriptions"]["Row"]["status"];

const STATUSES: SubStatus[] = ["trialing", "active", "past_due", "canceled", "incomplete", "incomplete_expired", "unpaid", "paused"];

export type StripeWebhookDeps = {
  admin: Admin;
  stripe: Stripe;
  webhookSecret: string;
  allowLive: boolean;
};

/**
 * Verarbeitet Stripe-Webhooks: Signaturprüfung → Live-Schutz → Idempotenz →
 * Abo-Status synchronisieren. Abos sind ausschließlich hierüber beschreibbar.
 */
export async function handleStripeWebhook(deps: StripeWebhookDeps, rawBody: string, signature: string | null) {
  const { admin, stripe } = deps;
  let event: Stripe.Event;
  try {
    if (!signature) throw new Error("missing");
    event = stripe.webhooks.constructEvent(rawBody, signature, deps.webhookSecret);
  } catch {
    logger.warn("stripe_webhook_invalid_signature");
    return { status: 400, body: { ok: false, error: "invalid_signature" } };
  }

  if (event.livemode && !deps.allowLive) {
    logger.warn("stripe_live_event_blocked", { type: event.type });
    return { status: 200, body: { ok: true, ignored: "live_mode_not_allowed" } };
  }

  const { error: insertErr } = await admin.from("webhook_events").insert({
    source: "stripe",
    provider: "stripe",
    event_id: event.id,
    event_type: event.type,
  });
  if (insertErr?.code === "23505") {
    const { data: existing } = await admin.from("webhook_events").select("status")
      .eq("source", "stripe").eq("provider", "stripe").eq("event_id", event.id).single();
    if (existing?.status !== "failed") return { status: 200, body: { ok: true, duplicate: true } };
  } else if (insertErr) {
    throw insertErr;
  }

  try {
    const workspaceId = await processEvent(admin, stripe, event);
    await admin.from("webhook_events")
      .update({ status: "processed", processed_at: new Date().toISOString(), workspace_id: workspaceId, error_message: null })
      .eq("source", "stripe").eq("provider", "stripe").eq("event_id", event.id);
    return { status: 200, body: { ok: true } };
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 200) : "unknown";
    await admin.from("webhook_events").update({ status: "failed", error_message: message })
      .eq("source", "stripe").eq("provider", "stripe").eq("event_id", event.id);
    logger.error("stripe_webhook_failed", { type: event.type });
    return { status: 500, body: { ok: false, error: "processing_failed" } };
  }
}

async function workspaceFor(admin: Admin, metaWorkspace: string | undefined, customerId: string | null): Promise<string | null> {
  if (metaWorkspace && /^[0-9a-f-]{36}$/.test(metaWorkspace)) {
    const { data } = await admin.from("workspaces").select("id").eq("id", metaWorkspace).maybeSingle();
    if (data) return data.id;
  }
  if (customerId) {
    const { data } = await admin.from("subscriptions").select("workspace_id").eq("stripe_customer_id", customerId).maybeSingle();
    if (data) return data.workspace_id;
  }
  return null;
}

export async function syncSubscription(admin: Admin, sub: Stripe.Subscription): Promise<string | null> {
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const workspaceId = await workspaceFor(admin, sub.metadata?.workspace_id, customerId);
  if (!workspaceId) throw new Error("workspace_not_found");
  const item = sub.items.data[0];
  const priceId = item?.price?.id ?? null;
  const plan = planForPrice(priceId);
  const status = (STATUSES as string[]).includes(sub.status) ? (sub.status as SubStatus) : "incomplete";
  const { error } = await admin.from("subscriptions").update({
    status,
    ...(plan ? { plan } : {}),
    stripe_customer_id: customerId,
    stripe_subscription_id: sub.id,
    stripe_price_id: priceId,
    current_period_end: item?.current_period_end ? new Date(item.current_period_end * 1000).toISOString() : null,
    cancel_at_period_end: sub.cancel_at_period_end,
    trial_ends_at: sub.trial_end ? new Date(sub.trial_end * 1000).toISOString() : null,
    livemode: sub.livemode,
  }).eq("workspace_id", workspaceId);
  if (error) throw error;
  return workspaceId;
}

async function processEvent(admin: Admin, stripe: Stripe, event: Stripe.Event): Promise<string | null> {
  switch (event.type) {
    case "checkout.session.completed": {
      const s = event.data.object;
      if (s.mode !== "subscription" || !s.subscription) return null;
      const subId = typeof s.subscription === "string" ? s.subscription : s.subscription.id;
      const sub = await stripe.subscriptions.retrieve(subId);
      if (!sub.metadata?.workspace_id && s.client_reference_id) sub.metadata = { ...sub.metadata, workspace_id: s.client_reference_id };
      return syncSubscription(admin, sub);
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
    case "customer.subscription.paused":
    case "customer.subscription.resumed":
      return syncSubscription(admin, event.data.object);
    case "invoice.payment_failed": {
      const inv = event.data.object;
      const customerId = typeof inv.customer === "string" ? inv.customer : (inv.customer?.id ?? null);
      const workspaceId = await workspaceFor(admin, undefined, customerId);
      if (!workspaceId) return null;
      const { data: owners } = await admin.from("workspace_members").select("user_id").eq("workspace_id", workspaceId).eq("role", "owner");
      if (owners?.length) {
        await admin.from("notifications").upsert(
          owners.map((o) => ({
            workspace_id: workspaceId, user_id: o.user_id, type: "system" as const,
            title: "Zahlung fehlgeschlagen", body: "Bitte aktualisieren Sie Ihre Zahlungsmethode im Kundenportal.",
            link: "/abonnement", dedupe_key: `invoice-failed:${inv.id}`,
          })),
          { onConflict: "user_id,dedupe_key", ignoreDuplicates: true },
        );
      }
      return workspaceId;
    }
    default:
      return null; // nicht benötigte Ereignisse werden quittiert
  }
}
