import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv, serverEnv } from "@/lib/env";

/**
 * Privilegierter Client (service_role / secret key).
 * NUR serverseitig und NUR nach geprüfter Berechtigung verwenden.
 */
export function createAdminClient() {
  const { supabaseSecretKey } = serverEnv();
  if (!publicEnv.supabaseUrl || !supabaseSecretKey) {
    throw new Error("Supabase ist nicht konfiguriert (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SECRET_KEY fehlen).");
  }
  return createClient(publicEnv.supabaseUrl, supabaseSecretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
