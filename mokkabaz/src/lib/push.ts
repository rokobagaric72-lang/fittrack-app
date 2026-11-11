import "server-only";
import webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";
import { publicEnv, serverEnv } from "@/lib/env";

let configured: boolean | null = null;

function ensureConfigured() {
  if (configured !== null) return configured;
  const { vapidPrivateKey, vapidSubject } = serverEnv();
  configured = Boolean(publicEnv.vapidPublicKey && vapidPrivateKey);
  if (configured) webpush.setVapidDetails(vapidSubject, publicEnv.vapidPublicKey, vapidPrivateKey);
  return configured;
}

export function isPushConfigured() {
  return ensureConfigured();
}

/**
 * Sendet eine Push-Nachricht an alle Geräte eines Kunden – nur wenn er
 * eingewilligt hat. Fehler werden geschluckt (Push ist "nice to have").
 */
export async function sendPushToUser(userId: string, payload: { title: string; body: string; url?: string }) {
  if (!ensureConfigured()) return;
  const admin = createAdminClient();
  const { data: profile } = await admin.from("profiles").select("push_consent").eq("id", userId).maybeSingle();
  if (!profile?.push_consent) return;
  const { data: subs } = await admin.from("push_subscriptions").select("id, endpoint, p256dh, auth").eq("user_id", userId);
  await Promise.all(
    (subs ?? []).map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ ...payload, url: payload.url ?? "/karte" }),
          { TTL: 60 * 60 * 24 },
        );
      } catch (err: unknown) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) await admin.from("push_subscriptions").delete().eq("id", s.id);
      }
    }),
  );
}
