import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/server/env";

/**
 * Service-Role-Client – umgeht RLS!
 * Nur für: Webhooks, Cron-Jobs, Einladungs-E-Mails, Plattform-Admin, Kontolöschung.
 * Darf niemals in Client-Komponenten importiert werden („server-only“ erzwingt das).
 */
export function createSupabaseAdminClient() {
  const key = serverEnv().SUPABASE_SERVICE_ROLE_KEY;
  if (!publicEnv.supabaseUrl || !key) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY ist nicht konfiguriert.");
  }
  return createClient<Database>(publicEnv.supabaseUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export function isAdminClientConfigured(): boolean {
  return Boolean(publicEnv.supabaseUrl && serverEnv().SUPABASE_SERVICE_ROLE_KEY);
}

export type AdminSupabaseClient = ReturnType<typeof createSupabaseAdminClient>;
