import { createAdminClient } from "@/lib/supabase/admin";
import { appleWalletConfig } from "@/lib/wallet/apple";

type Ctx = { params: Promise<{ deviceId: string; passTypeId: string }> };

/** Apple: Welche Pässe dieses Geräts wurden seit "passesUpdatedSince" geändert? */
export async function GET(request: Request, { params }: Ctx) {
  const { deviceId, passTypeId } = await params;
  if (passTypeId !== appleWalletConfig().passTypeId) return new Response(null, { status: 404 });
  const since = new URL(request.url).searchParams.get("passesUpdatedSince");
  const admin = createAdminClient();
  const { data: regs } = await admin
    .from("wallet_registrations")
    .select("card_id")
    .eq("device_library_id", deviceId)
    .eq("pass_type_id", passTypeId);
  const ids = (regs ?? []).map((r) => r.card_id);
  if (ids.length === 0) return new Response(null, { status: 204 });
  let q = admin.from("loyalty_cards").select("id, updated_at").in("id", ids);
  if (since && /^\d+$/.test(since)) q = q.gt("updated_at", new Date(Number(since)).toISOString());
  const { data: cards } = await q;
  if (!cards || cards.length === 0) return new Response(null, { status: 204 });
  const last = Math.max(...cards.map((c) => new Date(c.updated_at).getTime()));
  return Response.json({ serialNumbers: cards.map((c) => c.id), lastUpdated: String(last) });
}
