import { assertRole } from "@/lib/auth";
import { loadCardState } from "@/lib/data/customer";
import { handleRouteError, json } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Aktueller Kartenstand – wird von der Kundenkarte regelmäßig abgefragt. */
export async function GET() {
  try {
    const session = await assertRole(["customer", "staff", "admin"]);
    const state = await loadCardState(session.userId);
    return json({ ok: true, blocked: session.profile.is_blocked, ...state });
  } catch (err) {
    return handleRouteError(err);
  }
}
