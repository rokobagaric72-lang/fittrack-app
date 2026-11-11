import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/env";
import type { AppRole, Profile } from "@/lib/types";

export interface Session {
  userId: string;
  email: string;
  profile: Profile;
}

/**
 * Liefert den verifizierten Benutzer (getUser() prüft das Token beim
 * Auth-Server) samt Profil – oder null. Pro Request gecacht.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  // Profil über den Admin-Client, damit Rollen-/Sperrstatus immer aktuell ist.
  const { data: profile } = await createAdminClient()
    .from("profiles")
    .select("*")
    .eq("id", data.user.id)
    .maybeSingle<Profile>();
  if (!profile) return null;
  return { userId: data.user.id, email: data.user.email ?? profile.email, profile };
});

const LOGIN_FOR: Record<AppRole, string> = {
  customer: "/anmelden",
  staff: "/mitarbeiter/login",
  admin: "/admin/login",
};

/** Für Seiten: leitet um, wenn nicht angemeldet bzw. Rolle unzureichend. */
export async function requireRole(roles: AppRole[], loginPath?: string): Promise<Session> {
  const session = await getSession();
  const login = loginPath ?? LOGIN_FOR[roles[0]];
  if (!session) redirect(login);
  if (!roles.includes(session.profile.role)) redirect(`${login}?error=forbidden`);
  if (session.profile.is_blocked && session.profile.role !== "customer") redirect(`${login}?error=blocked`);
  return session;
}

export const requireCustomer = () => requireRole(["customer", "staff", "admin"], "/anmelden");
export const requireStaff = () => requireRole(["staff", "admin"], "/mitarbeiter/login");
export const requireAdmin = () => requireRole(["admin"], "/admin/login");

/** Für API-Routen / Server Actions: wirft statt umzuleiten. */
export class AuthError extends Error {
  constructor(public status: 401 | 403, message: string) {
    super(message);
  }
}

export async function assertRole(roles: AppRole[]): Promise<Session> {
  const session = await getSession();
  if (!session) throw new AuthError(401, "Bitte melden Sie sich an.");
  if (!roles.includes(session.profile.role)) throw new AuthError(403, "Keine Berechtigung.");
  if (session.profile.is_blocked && session.profile.role !== "customer") {
    throw new AuthError(403, "Dieses Konto ist gesperrt.");
  }
  return session;
}
