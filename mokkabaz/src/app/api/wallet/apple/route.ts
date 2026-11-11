import { assertRole } from "@/lib/auth";
import { buildPass, isAppleWalletConfigured, loadWalletCard } from "@/lib/wallet/apple";
import { createAdminClient } from "@/lib/supabase/admin";
import { fail, handleRouteError } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Download des eigenen Wallet-Passes (.pkpass) für angemeldete Kunden. */
export async function GET() {
  try {
    const session = await assertRole(["customer", "staff", "admin"]);
    if (!isAppleWalletConfigured()) return fail("not_configured", "Apple Wallet ist noch nicht eingerichtet.", 503);
    if (session.profile.is_blocked) return fail("customer_blocked", "Dieses Konto ist gesperrt.", 403);
    const card = await loadWalletCard({ customerId: session.userId });
    if (!card) return fail("card_not_found", "Keine Stempelkarte gefunden.", 404);
    const pass = buildPass(card);
    await createAdminClient().rpc("_audit", {
      p_actor: session.userId,
      p_action: "wallet.pass_downloaded",
      p_target_type: "card",
      p_target_id: card.cardId,
      p_details: { version: card.walletVersion },
      p_ip: null,
    });
    return new Response(new Uint8Array(pass), {
      headers: {
        "Content-Type": "application/vnd.apple.pkpass",
        "Content-Disposition": 'attachment; filename="mokkabaz.pkpass"',
        "Cache-Control": "no-store",
        "Last-Modified": new Date(card.updatedAt).toUTCString(),
      },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
