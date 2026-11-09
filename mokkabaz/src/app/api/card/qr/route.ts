import { assertRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createQrToken } from "@/lib/qr-token";
import { serverEnv } from "@/lib/env";
import { fail, handleRouteError, json } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Liefert einen frischen, signierten QR-Token für die EIGENE Karte. */
export async function GET() {
  try {
    const session = await assertRole(["customer", "staff", "admin"]);
    const supabase = await createClient();
    const { data: card } = await supabase
      .from("loyalty_cards")
      .select("public_id, short_code")
      .eq("customer_id", session.userId)
      .maybeSingle();
    if (!card) return fail("card_not_found", "Keine Stempelkarte gefunden.", 404);
    const env = serverEnv();
    const { token, expiresAt } = createQrToken(card.public_id, env.qrSigningSecret, env.qrTokenTtlSeconds);
    return json({ ok: true, token, expiresAt, shortCode: card.short_code, serverTime: Math.floor(Date.now() / 1000) });
  } catch (err) {
    return handleRouteError(err);
  }
}
