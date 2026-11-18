import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, type AppSupabaseClient } from "@/lib/supabase/server";
import { can, type Permission, type WorkspaceRole } from "./permissions";

export const ACTIVE_WORKSPACE_COOKIE = "ap_ws";

export type WorkspaceSummary = {
  id: string;
  name: string;
  timezone: string;
  role: WorkspaceRole;
};

export type WorkspaceContext = {
  supabase: AppSupabaseClient;
  user: { id: string; email: string };
  profile: { full_name: string | null; email: string; is_platform_admin: boolean };
  workspace: WorkspaceSummary;
  role: WorkspaceRole;
  memberships: WorkspaceSummary[];
};

export class AuthorizationError extends Error {
  constructor(message = "Keine Berechtigung für diese Aktion.") {
    super(message);
    this.name = "AuthorizationError";
  }
}

/** Liefert den verifizierten Nutzer (JWT wird beim Auth-Server geprüft). */
export const getSessionUser = cache(async () => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return { supabase, user: { id: data.user.id, email: data.user.email ?? "" } };
});

export async function requireUser() {
  const session = await getSessionUser();
  if (!session) redirect("/login");
  return session;
}

/**
 * Ermittelt den aktiven Workspace. Das Cookie ist nur eine Präferenz – die
 * Mitgliedschaft wird bei jedem Request aus der Datenbank verifiziert.
 */
export const getWorkspaceContext = cache(async (): Promise<WorkspaceContext | null> => {
  const session = await getSessionUser();
  if (!session) return null;
  const { supabase, user } = session;

  const [{ data: memberships }, { data: profile }] = await Promise.all([
    supabase
      .from("workspace_members")
      .select("role, workspace:workspaces(id, name, timezone)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true }),
    supabase.from("profiles").select("full_name, email, is_platform_admin").eq("id", user.id).single(),
  ]);

  const list: WorkspaceSummary[] = (memberships ?? [])
    .filter((m) => m.workspace)
    .map((m) => ({
      id: m.workspace!.id,
      name: m.workspace!.name,
      timezone: m.workspace!.timezone,
      role: m.role as WorkspaceRole,
    }));

  if (list.length === 0) return null;

  const cookieStore = await cookies();
  const preferred = cookieStore.get(ACTIVE_WORKSPACE_COOKIE)?.value;
  const active = list.find((w) => w.id === preferred) ?? list[0];

  return {
    supabase,
    user,
    profile: profile ?? { full_name: null, email: user.email, is_platform_admin: false },
    workspace: active,
    role: active.role,
    memberships: list,
  };
});

/** Für Seiten: leitet zu Login bzw. Onboarding weiter. */
export async function requireWorkspace(): Promise<WorkspaceContext> {
  await requireUser();
  const ctx = await getWorkspaceContext();
  if (!ctx) redirect("/onboarding");
  return ctx;
}

/** Für Seiten mit Rollenprüfung. */
export async function requirePermission(permission: Permission): Promise<WorkspaceContext> {
  const ctx = await requireWorkspace();
  if (!can(ctx.role, permission)) redirect("/dashboard?fehler=keine-berechtigung");
  return ctx;
}

/** Für Server Actions: wirft statt umzuleiten. */
export async function actionContext(permission?: Permission): Promise<WorkspaceContext> {
  const ctx = await getWorkspaceContext();
  if (!ctx) throw new AuthorizationError("Bitte melden Sie sich an.");
  if (permission && !can(ctx.role, permission)) throw new AuthorizationError();
  return ctx;
}
