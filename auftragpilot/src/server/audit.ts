import "server-only";
import type { Json } from "@/types/database";
import type { WorkspaceContext } from "@/server/auth/context";
import { logger } from "@/server/logger";

/** Audit-Log über SQL-Funktion log_audit (Akteur = angemeldeter Nutzer). Keine Inhaltsdaten! */
export async function audit(
  ctx: Pick<WorkspaceContext, "supabase" | "workspace">,
  action: string,
  entityType?: string,
  entityId?: string,
  metadata: Record<string, Json> = {},
) {
  const { error } = await ctx.supabase.rpc("log_audit", {
    p_workspace: ctx.workspace.id,
    p_action: action,
    p_entity_type: entityType,
    p_entity_id: entityId,
    p_metadata: metadata,
  });
  if (error) logger.warn("audit_failed", { action, code: error.code });
}
