import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendPushToUser } from "@/lib/push";
import { notifyWalletUpdate } from "@/lib/wallet/apple";
import { serverEnv } from "@/lib/env";
import { fail, json } from "@/lib/http";

export const dynamic = "force-dynamic";

/**
 * Täglicher Job (z. B. Vercel Cron, 07:00 Uhr): vergibt Geburtstagsprämien.
 * Absicherung über "Authorization: Bearer <CRON_SECRET>".
 */
export async function GET(request: Request) {
  const secret = serverEnv().cronSecret;
  const given = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  if (
    !secret ||
    given.length !== expected.length ||
    !timingSafeEqual(Buffer.from(given), Buffer.from(expected))
  ) {
    return fail("unauthorized", "Nicht autorisiert.", 401);
  }
  const admin = createAdminClient();
  const since = new Date(Date.now() - 60_000).toISOString();
  const { data: count, error } = await admin.rpc("grant_birthday_rewards");
  if (error) return fail("server_error", error.message, 500);

  if (count > 0) {
    const { data: rows } = await admin
      .from("customer_rewards")
      .select("customer_id, title")
      .eq("source", "birthday")
      .gte("earned_at", since);
    await Promise.all(
      (rows ?? []).flatMap((r) => [
        notifyWalletUpdate({ customerId: r.customer_id }),
        sendPushToUser(r.customer_id, { title: "Alles Gute zum Geburtstag! 🎂", body: `Mokkabaz schenkt Ihnen „${r.title}“.` }),
      ]),
    );
  }
  return json({ ok: true, granted: count });
}
