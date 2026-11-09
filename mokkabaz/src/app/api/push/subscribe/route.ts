import { z } from "zod";
import { assertRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertSameOrigin, clientIp, fail, handleRouteError, json } from "@/lib/http";

const Subscription = z.object({
  endpoint: z.url().max(1000).refine((u) => u.startsWith("https://"), "https erforderlich"),
  keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(8).max(100) }),
});

/** Push-Abo speichern – gleichzeitig ausdrückliche Einwilligung (DSGVO). */
export async function POST(request: Request) {
  try {
    await assertSameOrigin(request);
    const session = await assertRole(["customer", "staff", "admin"]);
    const parsed = Subscription.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return fail("invalid_request", "Ungültiges Push-Abonnement.");
    const admin = createAdminClient();
    const { error } = await admin.from("push_subscriptions").upsert(
      {
        user_id: session.userId,
        endpoint: parsed.data.endpoint,
        p256dh: parsed.data.keys.p256dh,
        auth: parsed.data.keys.auth,
        user_agent: request.headers.get("user-agent")?.slice(0, 300) ?? null,
      },
      { onConflict: "endpoint" },
    );
    if (error) throw error;
    await admin.from("profiles").update({ push_consent: true }).eq("id", session.userId);
    await admin.rpc("_audit", {
      p_actor: session.userId,
      p_action: "consent.push_granted",
      p_target_type: "profile",
      p_target_id: session.userId,
      p_details: {},
      p_ip: await clientIp(),
    });
    return json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}

/** Push abbestellen und Einwilligung widerrufen. */
export async function DELETE(request: Request) {
  try {
    await assertSameOrigin(request);
    const session = await assertRole(["customer", "staff", "admin"]);
    const admin = createAdminClient();
    await admin.from("push_subscriptions").delete().eq("user_id", session.userId);
    await admin.from("profiles").update({ push_consent: false }).eq("id", session.userId);
    await admin.rpc("_audit", {
      p_actor: session.userId,
      p_action: "consent.push_revoked",
      p_target_type: "profile",
      p_target_id: session.userId,
      p_details: {},
      p_ip: await clientIp(),
    });
    return json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
