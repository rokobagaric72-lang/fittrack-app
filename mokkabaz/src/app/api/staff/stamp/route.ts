import { after } from "next/server";
import { z } from "zod";
import { assertRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { errorMessage } from "@/lib/messages";
import { sendPushToUser } from "@/lib/push";
import { notifyWalletUpdate } from "@/lib/wallet/apple";
import { assertSameOrigin, clientIp, fail, handleRouteError, json } from "@/lib/http";

const Body = z.object({
  sessionId: z.uuid(),
  count: z.number().int().min(1).max(20),
  idempotencyKey: z.uuid(),
});

/**
 * Schritt 2: Stempel vergeben. Atomar in der Datenbank (Sperre auf Karte
 * und Sitzung), idempotent über idempotencyKey, einmalig pro Sitzung.
 */
export async function POST(request: Request) {
  try {
    await assertSameOrigin(request);
    const session = await assertRole(["staff", "admin"]);
    const parsed = Body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail("invalid_request", errorMessage("invalid_request"));

    const { data, error } = await createAdminClient().rpc("staff_award_stamps", {
      p_staff_id: session.userId,
      p_session_id: parsed.data.sessionId,
      p_count: parsed.data.count,
      p_idempotency_key: parsed.data.idempotencyKey,
      p_ip: await clientIp(),
    });
    if (error) throw error;
    if (!data?.ok) {
      return fail(data?.error, errorMessage(data?.error), data?.error === "forbidden" ? 403 : 409, {
        retryAfter: data?.retry_after,
      });
    }

    if (!data.duplicate && data.customer_id) after(() => notifyWalletUpdate({ customerId: data.customer_id }));
    const newRewards = (data.new_rewards ?? []) as { title: string }[];
    if (newRewards.length > 0 && data.customer_id) {
      after(() =>
        sendPushToUser(data.customer_id, {
          title: "Ihre Prämie ist da! ☕",
          body: `„${newRewards[0].title}“ wartet beim nächsten Besuch auf Sie.`,
        }),
      );
    }
    return json(data);
  } catch (err) {
    return handleRouteError(err);
  }
}
