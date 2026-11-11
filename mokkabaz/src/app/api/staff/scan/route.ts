import { randomUUID } from "node:crypto";
import { z } from "zod";
import { assertRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyQrToken, verifyWalletToken } from "@/lib/qr-token";
import { serverEnv } from "@/lib/env";
import { errorMessage } from "@/lib/messages";
import { assertSameOrigin, clientIp, fail, handleRouteError, json } from "@/lib/http";

const Body = z.union([
  z.object({ token: z.string().min(10).max(200) }),
  z.object({ code: z.string().trim().regex(/^[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}$/) }),
]);

/**
 * Schritt 1 der Stempelvergabe: QR-Code (oder Kurzcode) prüfen und eine
 * Scan-Sitzung eröffnen. Es wird noch NICHT gestempelt.
 */
export async function POST(request: Request) {
  try {
    await assertSameOrigin(request);
    const session = await assertRole(["staff", "admin"]);
    const parsed = Body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail("malformed", errorMessage("malformed"));

    const admin = createAdminClient();
    const ip = await clientIp();
    let method: "qr" | "code" | "wallet";
    let lookup: string;
    let nonce: string;

    if ("token" in parsed.data && parsed.data.token.startsWith("MKBW1.")) {
      // Apple-Wallet-Pass: statischer, signierter Barcode mit Versionsnummer
      const verified = verifyWalletToken(parsed.data.token, serverEnv().qrSigningSecret);
      const { data: card } = verified.ok
        ? await admin.from("loyalty_cards").select("wallet_version").eq("public_id", verified.publicId).maybeSingle()
        : { data: null };
      if (!verified.ok || !card || card.wallet_version !== verified.version) {
        const reason = !verified.ok ? verified.error : !card ? "malformed" : "revoked";
        await admin.rpc("_audit", {
          p_actor: session.userId,
          p_action: `scan.rejected_wallet_${reason}`,
          p_target_type: "card",
          p_target_id: null,
          p_details: {},
          p_ip: ip,
        });
        return fail(reason, errorMessage(reason === "revoked" ? "wallet_revoked" : reason), 422);
      }
      method = "wallet";
      lookup = verified.publicId;
      nonce = `wallet:${randomUUID()}`;
    } else if ("token" in parsed.data) {
      const verified = verifyQrToken(parsed.data.token, serverEnv().qrSigningSecret);
      if (!verified.ok) {
        await admin.rpc("_audit", {
          p_actor: session.userId,
          p_action: `scan.rejected_${verified.error}`,
          p_target_type: "card",
          p_target_id: null,
          p_details: {},
          p_ip: ip,
        });
        return fail(verified.error, errorMessage(verified.error), 422);
      }
      method = "qr";
      lookup = verified.publicId;
      nonce = verified.nonce;
    } else {
      // Manuelle Eingabe: jede Eingabe erzeugt eine eigene Sitzung,
      // Cooldown und Audit-Log schützen vor Missbrauch.
      const raw = parsed.data.code.toUpperCase().replace("-", "");
      method = "code";
      lookup = `${raw.slice(0, 4)}-${raw.slice(4)}`;
      nonce = `code:${randomUUID()}`;
    }

    const { data, error } = await admin.rpc("staff_open_card", {
      p_staff_id: session.userId,
      p_method: method,
      p_lookup: lookup,
      p_nonce: nonce,
      p_ip: ip,
    });
    if (error) throw error;
    if (!data?.ok) return fail(data?.error, errorMessage(data?.error), 422);
    return json(data);
  } catch (err) {
    return handleRouteError(err);
  }
}
