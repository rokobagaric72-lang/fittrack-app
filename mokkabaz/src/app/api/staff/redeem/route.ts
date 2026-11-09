import { after } from "next/server";
import { z } from "zod";
import { notifyWalletUpdate } from "@/lib/wallet/apple";
import { assertRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { errorMessage } from "@/lib/messages";
import { assertSameOrigin, clientIp, fail, handleRouteError, json } from "@/lib/http";

const Body = z.object({ sessionId: z.uuid(), rewardId: z.uuid() });

/** Prämie einlösen – nur mit gültiger Scan-Sitzung, genau einmal. */
export async function POST(request: Request) {
  try {
    await assertSameOrigin(request);
    const session = await assertRole(["staff", "admin"]);
    const parsed = Body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail("invalid_request", errorMessage("invalid_request"));

    const { data, error } = await createAdminClient().rpc("staff_redeem_reward", {
      p_staff_id: session.userId,
      p_session_id: parsed.data.sessionId,
      p_reward_id: parsed.data.rewardId,
      p_ip: await clientIp(),
    });
    if (error) throw error;
    if (!data?.ok) return fail(data?.error, errorMessage(data?.error), 409);
    after(async () => {
      const { data: cr } = await createAdminClient()
        .from("customer_rewards")
        .select("customer_id")
        .eq("id", parsed.data.rewardId)
        .maybeSingle();
      if (cr) await notifyWalletUpdate({ customerId: cr.customer_id });
    });
    return json(data);
  } catch (err) {
    return handleRouteError(err);
  }
}
