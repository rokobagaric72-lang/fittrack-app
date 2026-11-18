import "server-only";
import { redirect } from "next/navigation";
import { createSupabaseAdminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
import { getSessionUser } from "@/server/auth/context";
import { platformAdminAllowlist } from "@/server/env";

/**
 * Separate Berechtigungsprüfung für den Plattform-Adminbereich:
 * 1) profiles.is_platform_admin = true (nur per SQL/Service-Role setzbar) UND
 * 2) falls PLATFORM_ADMIN_EMAILS gesetzt ist: E-Mail muss in der Allowlist stehen.
 */
export async function isPlatformAdmin(userId: string, email: string): Promise<boolean> {
  if (!isAdminClientConfigured()) return false;
  const admin = createSupabaseAdminClient();
  const { data } = await admin.from("profiles").select("is_platform_admin").eq("id", userId).maybeSingle();
  if (!data?.is_platform_admin) return false;
  const allowlist = platformAdminAllowlist();
  return allowlist.length === 0 || allowlist.includes(email.toLowerCase());
}

export async function requirePlatformAdmin() {
  const session = await getSessionUser();
  if (!session) redirect("/login?next=/admin");
  if (!(await isPlatformAdmin(session.user.id, session.user.email))) redirect("/dashboard?fehler=keine-berechtigung");
  return session;
}
