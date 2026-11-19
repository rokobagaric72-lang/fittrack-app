import type { Metadata } from "next";
import { WorkspaceProfileForm } from "@/components/settings/forms";
import type { WorkspaceProfileInput } from "@/validation/settings";
import { requireWorkspace } from "@/server/auth/context";
import { can } from "@/server/auth/permissions";

export const metadata: Metadata = { title: "Unternehmen" };

export default async function CompanySettingsPage() {
  const ctx = await requireWorkspace();
  const { data: w } = await ctx.supabase.from("workspaces").select("*").eq("id", ctx.workspace.id).single();
  if (!w) throw new Error("workspace_missing");
  return (
    <WorkspaceProfileForm
      canEdit={can(ctx.role, "workspace.update")}
      defaults={{
        name: w.name, contactName: w.contact_name ?? "", email: w.email ?? "", phone: w.phone ?? "",
        trade: w.trade as WorkspaceProfileInput["trade"], timezone: w.timezone as WorkspaceProfileInput["timezone"],
        street: w.street ?? "", postalCode: w.postal_code ?? "", city: w.city ?? "",
      }}
    />
  );
}
