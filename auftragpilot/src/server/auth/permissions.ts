export type WorkspaceRole = "owner" | "member";

/**
 * Zentrale Rechte-Matrix. Wird serverseitig (Actions/Seiten) geprüft;
 * die Datenbank erzwingt dieselben Regeln zusätzlich per RLS.
 */
const OWNER_ONLY = new Set([
  "workspace.update",
  "workspace.delete",
  "members.manage",
  "billing.manage",
  "integrations.manage",
  "assistant.manage",
  "data.export",
  "audit.read",
  "leads.delete",
  "offers.delete",
  "calls.delete",
  "demo.manage",
] as const);

export type Permission =
  | "workspace.update"
  | "workspace.delete"
  | "members.manage"
  | "billing.manage"
  | "integrations.manage"
  | "assistant.manage"
  | "data.export"
  | "audit.read"
  | "leads.delete"
  | "offers.delete"
  | "calls.delete"
  | "demo.manage"
  | "records.write";

export function can(role: WorkspaceRole, permission: Permission): boolean {
  if (role === "owner") return true;
  return !OWNER_ONLY.has(permission as never);
}

export const ROLE_LABELS: Record<WorkspaceRole, string> = {
  owner: "Inhaber",
  member: "Mitarbeiter",
};
