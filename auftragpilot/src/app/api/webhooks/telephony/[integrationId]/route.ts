import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/rate-limit";
import { logger } from "@/server/logger";
import { handleTelephonyWebhook } from "@/server/services/telephony-webhook";

const MAX_BODY_BYTES = 256 * 1024;

/** Eingehende Anrufereignisse eines Telefonieanbieters (oder n8n). */
export async function POST(request: NextRequest, ctx: RouteContext<"/api/webhooks/telephony/[integrationId]">) {
  const { integrationId } = await ctx.params;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const limit = rateLimit(`telephony:${integrationId}:${ip}`, 120, 60_000);
  if (!limit.ok) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429, headers: { "retry-after": String(limit.retryAfterSeconds) } });
  }
  if (!isAdminClientConfigured()) {
    return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
  }
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) return NextResponse.json({ ok: false, error: "payload_too_large" }, { status: 413 });
  const rawBody = await request.text();
  if (Buffer.byteLength(rawBody) > MAX_BODY_BYTES) {
    return NextResponse.json({ ok: false, error: "payload_too_large" }, { status: 413 });
  }
  try {
    const outcome = await handleTelephonyWebhook(createSupabaseAdminClient(), integrationId, rawBody, request.headers);
    return NextResponse.json(outcome.body, { status: outcome.status });
  } catch (error) {
    logger.error("telephony_webhook_error", { name: error instanceof Error ? error.name : "unknown" });
    return NextResponse.json({ ok: false, error: "internal_error" }, { status: 500 });
  }
}
