import "server-only";
import type { WorkspaceContext } from "@/server/auth/context";
import type { WorkspaceRole } from "@/server/auth/permissions";

export type MemberOption = { userId: string; name: string; email: string; role: WorkspaceRole };

export async function listMembers(ctx: WorkspaceContext): Promise<MemberOption[]> {
  const { data } = await ctx.supabase
    .from("workspace_members")
    .select("user_id, role, created_at, profile:profiles(full_name, email)")
    .eq("workspace_id", ctx.workspace.id)
    .order("created_at", { ascending: true });
  return (data ?? []).map((m) => ({
    userId: m.user_id,
    role: m.role as WorkspaceRole,
    name: m.profile?.full_name || m.profile?.email || "Unbekannt",
    email: m.profile?.email ?? "",
  }));
}

export function memberName(members: MemberOption[], id: string | null | undefined): string | null {
  if (!id) return null;
  return members.find((m) => m.userId === id)?.name ?? null;
}
