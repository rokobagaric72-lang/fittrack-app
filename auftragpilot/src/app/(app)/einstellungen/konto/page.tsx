import type { Metadata } from "next";
import { LogOut } from "lucide-react";
import { DangerZone } from "@/components/settings/danger-zone";
import { AccountForm, ChangePasswordForm } from "@/components/settings/forms";
import { ActionButton } from "@/components/shared/action-button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { deleteAccountAction, leaveWorkspaceAction } from "@/server/actions/settings";
import { requireWorkspace } from "@/server/auth/context";

export const metadata: Metadata = { title: "Konto" };

export default async function AccountPage() {
  const ctx = await requireWorkspace();
  const { data: p } = await ctx.supabase.from("profiles").select("full_name, phone").eq("id", ctx.user.id).single();
  return (
    <>
      <AccountForm email={ctx.user.email} defaults={{ fullName: p?.full_name ?? "", phone: p?.phone ?? "" }} />
      <ChangePasswordForm />
      {ctx.memberships.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Workspace verlassen</CardTitle>
            <CardDescription>Sie verlieren den Zugriff auf „{ctx.workspace.name}“. Der letzte Inhaber kann den Workspace nicht verlassen.</CardDescription>
          </CardHeader>
          <CardContent>
            <ActionButton variant="outline" action={leaveWorkspaceAction}
              confirm={{ title: "Workspace verlassen?", description: "Sie benötigen eine neue Einladung, um wieder beizutreten.", confirmLabel: "Verlassen", destructive: true }}>
              <LogOut /> Workspace verlassen
            </ActionButton>
          </CardContent>
        </Card>
      )}
      <DangerZone
        title="Konto löschen"
        description="Löscht Ihr Konto dauerhaft. Betriebe, in denen Sie der einzige Nutzer sind, werden mit gelöscht."
        confirmValue={ctx.user.email}
        confirmLabel="Zur Bestätigung Ihre E-Mail-Adresse eingeben"
        buttonLabel="Konto endgültig löschen"
        action={deleteAccountAction}
      />
    </>
  );
}
