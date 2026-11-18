import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/types/database";
import { publicEnv } from "@/lib/env";

/**
 * Server-Client mit der Session des angemeldeten Nutzers.
 * Alle Abfragen laufen mit dessen JWT → Row Level Security greift.
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  return createServerClient<Database>(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // In Server Components nicht setzbar – Session-Refresh übernimmt proxy.ts.
        }
      },
    },
  });
}

export type AppSupabaseClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;
