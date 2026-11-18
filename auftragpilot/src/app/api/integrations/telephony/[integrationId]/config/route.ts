import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/rate-limit";
import { decryptSecret, sha256Hex, safeEqualHex } from "@/server/crypto";

/**
 * Konfigurationsschnittstelle für externe Telefonie-/Voice-AI-Anbieter:
 * liefert Begrüßung, KI-Hinweis, Öffnungszeiten, FAQ und Notfallregeln.
 * Authentifizierung: "Authorization: Bearer <Webhook-Secret>".
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/integrations/telephony/[integrationId]/config">) {
  const { integrationId } = await ctx.params;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!rateLimit(`tel-config:${ip}`, 60, 60_000).ok) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  if (!isAdminClientConfigured() || !/^[0-9a-f-]{36}$/.test(integrationId)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const admin = createSupabaseAdminClient();
  const { data: integration } = await admin
    .from("integrations").select("id, workspace_id, status").eq("id", integrationId).eq("kind", "telephony").maybeSingle();
  const { data: secretRow } = integration
    ? await admin.from("integration_secrets").select("webhook_secret_encrypted").eq("integration_id", integration.id).maybeSingle()
    : { data: null };
  const valid =
    integration && integration.status !== "not_connected" && secretRow?.webhook_secret_encrypted && token &&
    safeEqualHex(sha256Hex(token), sha256Hex(decryptSecret(secretRow.webhook_secret_encrypted)));
  if (!valid) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const [{ data: s }, { data: ws }] = await Promise.all([
    admin.from("assistant_settings").select("*").eq("workspace_id", integration.workspace_id).single(),
    admin.from("workspaces").select("name, timezone, opening_hours").eq("id", integration.workspace_id).single(),
  ]);
  return NextResponse.json(
    {
      business_name: s?.business_name ?? ws?.name,
      language: s?.language,
      greeting: s?.greeting,
      ai_disclosure: s?.ai_disclosure,
      behavior: s?.behavior,
      emergency_rules: s?.emergency_rules,
      emergency_keywords: s?.emergency_keywords ?? [],
      escalation_phone: s?.escalation_phone,
      faqs: s?.faqs ?? [],
      opening_hours: ws?.opening_hours ?? {},
      timezone: ws?.timezone,
      mode: s?.mode,
      record_transcripts: s?.record_transcripts ?? false,
      policy: {
        no_binding_commitments: true,
        human_review_for_emergencies: true,
        must_disclose_ai: true,
      },
    },
    { headers: { "cache-control": "no-store" } },
  );
}
