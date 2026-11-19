"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { PLAN_IDS } from "@/config/plans";
import type { ActionResult } from "@/lib/action-result";
import { publicEnv } from "@/lib/env";
import { createSupabaseAdminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
import { getStripe, priceIdFor, stripeStatus } from "@/integrations/stripe/config";
import { actionContext } from "@/server/auth/context";
import { audit } from "@/server/audit";
import { UserFacingError, parseInput, runAction } from "@/server/errors";
import { enforceRateLimit } from "@/server/request";

function requireStripe() {
  const s = stripeStatus();
  if (s.state === "not_configured") throw new UserFacingError("Stripe ist nicht konfiguriert. Es können keine Abonnements abgeschlossen werden.");
  if (s.state === "blocked_live") throw new UserFacingError(s.reason);
  if (!isAdminClientConfigured()) throw new UserFacingError("Server-Konfiguration unvollständig (Service-Role-Schlüssel).");
}

const planInput = z.object({ plan: z.enum(PLAN_IDS) });

export async function startCheckoutAction(input: unknown): Promise<ActionResult> {
  let url: string | null = null;
  const result = await runAction<undefined>(async () => {
    const ctx = await actionContext("billing.manage");
    requireStripe();
    await enforceRateLimit("checkout", 10, 60 * 60_000, ctx.workspace.id);
    const { plan } = parseInput(planInput, input);
    const price = priceIdFor(plan);
    if (!price) throw new UserFacingError(`Für den Tarif „${plan}“ ist keine Stripe-Preis-ID hinterlegt.`);
    const stripe = getStripe();
    const admin = createSupabaseAdminClient();
    const { data: sub } = await admin.from("subscriptions").select("stripe_customer_id, stripe_subscription_id, status").eq("workspace_id", ctx.workspace.id).single();
    if (sub?.stripe_subscription_id && ["active", "trialing", "past_due"].includes(sub.status)) {
      throw new UserFacingError("Es besteht bereits ein Abonnement. Tarifwechsel erfolgen im Kundenportal.");
    }
    let customerId = sub?.stripe_customer_id ?? null;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: ctx.user.email,
        name: ctx.workspace.name,
        metadata: { workspace_id: ctx.workspace.id },
      });
      customerId = customer.id;
      await admin.from("subscriptions").update({ stripe_customer_id: customerId }).eq("workspace_id", ctx.workspace.id);
    }
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      client_reference_id: ctx.workspace.id,
      line_items: [{ price, quantity: 1 }],
      subscription_data: { metadata: { workspace_id: ctx.workspace.id } },
      allow_promotion_codes: true,
      billing_address_collection: "required",
      tax_id_collection: { enabled: true },
      customer_update: { address: "auto", name: "auto" },
      locale: "de",
      success_url: `${publicEnv.appUrl}/abonnement?status=erfolg`,
      cancel_url: `${publicEnv.appUrl}/abonnement?status=abgebrochen`,
    });
    if (!session.url) throw new UserFacingError("Checkout konnte nicht gestartet werden.");
    url = session.url;
    await audit(ctx, "billing.checkout_started", "workspace", ctx.workspace.id, { plan });
    return { ok: true };
  });
  if (result.ok && url) redirect(url);
  return result;
}

export async function openBillingPortalAction(): Promise<ActionResult> {
  let url: string | null = null;
  const result = await runAction<undefined>(async () => {
    const ctx = await actionContext("billing.manage");
    requireStripe();
    const { data: sub } = await createSupabaseAdminClient().from("subscriptions").select("stripe_customer_id").eq("workspace_id", ctx.workspace.id).single();
    if (!sub?.stripe_customer_id) throw new UserFacingError("Noch kein Stripe-Kunde vorhanden. Bitte zuerst einen Tarif abschließen.");
    const session = await getStripe().billingPortal.sessions.create({
      customer: sub.stripe_customer_id,
      return_url: `${publicEnv.appUrl}/abonnement`,
      locale: "de",
    });
    url = session.url;
    return { ok: true };
  });
  if (result.ok && url) redirect(url);
  return result;
}
