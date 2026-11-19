import "server-only";
import Stripe from "stripe";
import { PLAN_IDS, type PlanId } from "@/config/plans";
import { serverEnv } from "@/server/env";

export type StripeStatus =
  | { state: "not_configured"; missing: string[] }
  | { state: "blocked_live"; reason: string }
  | { state: "test" | "live"; webhookConfigured: boolean; pricesConfigured: boolean };

/** Stripe-Status. Live-Schlüssel werden nur mit STRIPE_ALLOW_LIVE=true akzeptiert. */
export function stripeStatus(): StripeStatus {
  const env = serverEnv();
  if (!env.STRIPE_SECRET_KEY) return { state: "not_configured", missing: ["STRIPE_SECRET_KEY"] };
  const live = env.STRIPE_SECRET_KEY.startsWith("sk_live_") || env.STRIPE_SECRET_KEY.startsWith("rk_live_");
  if (live && env.STRIPE_ALLOW_LIVE !== "true") {
    return { state: "blocked_live", reason: "Live-Schlüssel erkannt, aber STRIPE_ALLOW_LIVE ist nicht „true“. Es werden keine echten Zahlungen ausgelöst." };
  }
  return {
    state: live ? "live" : "test",
    webhookConfigured: Boolean(env.STRIPE_WEBHOOK_SECRET),
    pricesConfigured: PLAN_IDS.every((p) => Boolean(priceIdFor(p))),
  };
}

export function priceIdFor(plan: PlanId): string | undefined {
  const env = serverEnv();
  return { starter: env.STRIPE_PRICE_STARTER, professional: env.STRIPE_PRICE_PROFESSIONAL, business: env.STRIPE_PRICE_BUSINESS }[plan];
}

export function planForPrice(priceId: string | null | undefined): PlanId | null {
  if (!priceId) return null;
  return PLAN_IDS.find((p) => priceIdFor(p) === priceId) ?? null;
}

export function getStripe(): Stripe {
  const status = stripeStatus();
  if (status.state === "not_configured" || status.state === "blocked_live") {
    throw new Error("stripe_not_available");
  }
  return new Stripe(serverEnv().STRIPE_SECRET_KEY!, { maxNetworkRetries: 2, timeout: 20_000 });
}
