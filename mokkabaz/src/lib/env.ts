/**
 * Zentrale, validierte Umgebungsvariablen.
 * Öffentliche Werte (NEXT_PUBLIC_*) dürfen im Browser landen,
 * alle anderen ausschließlich serverseitig verwendet werden.
 */
export const publicEnv = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseKey:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  vapidPublicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "",
};

export function isSupabaseConfigured() {
  return Boolean(publicEnv.supabaseUrl && publicEnv.supabaseKey);
}

export function serverEnv() {
  if (typeof window !== "undefined") throw new Error("serverEnv() darf nur auf dem Server genutzt werden");
  return {
    supabaseSecretKey: process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
    qrSigningSecret: process.env.QR_SIGNING_SECRET ?? "",
    qrTokenTtlSeconds: Number(process.env.QR_TOKEN_TTL_SECONDS ?? 90),
    cronSecret: process.env.CRON_SECRET ?? "",
    vapidPrivateKey: process.env.VAPID_PRIVATE_KEY ?? "",
    vapidSubject: process.env.VAPID_SUBJECT ?? "mailto:hallo@mokkabaz.de",
  };
}
