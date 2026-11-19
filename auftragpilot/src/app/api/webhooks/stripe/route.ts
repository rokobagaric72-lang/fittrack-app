import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/rate-limit";
import { getStripe, stripeStatus } from "@/integrations/stripe/config";
import { serverEnv } from "@/server/env";
import { handleStripeWebhook } from "@/server/services/stripe-webhook";

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!rateLimit(`stripe:${ip}`, 300, 60_000).ok) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  const env = serverEnv();
  const status = stripeStatus();
  if ((status.state !== "test" && status.state !== "live") || !env.STRIPE_WEBHOOK_SECRET || !isAdminClientConfigured()) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }
  const rawBody = await request.text();
  if (rawBody.length > 512 * 1024) return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
  const result = await handleStripeWebhook(
    { admin: createSupabaseAdminClient(), stripe: getStripe(), webhookSecret: env.STRIPE_WEBHOOK_SECRET, allowLive: env.STRIPE_ALLOW_LIVE === "true" },
    rawBody,
    request.headers.get("stripe-signature"),
  );
  return NextResponse.json(result.body, { status: result.status });
}
