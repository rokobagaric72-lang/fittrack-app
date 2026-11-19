import type { Metadata } from "next";
import Link from "next/link";
import { MailWarning, Users } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ActionButton } from "@/components/shared/action-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createSupabaseAdminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
import { acceptInvitationAction } from "@/server/actions/settings";
import { getSessionUser } from "@/server/auth/context";
import { ROLE_LABELS, type WorkspaceRole } from "@/server/auth/permissions";
import { sha256Hex } from "@/server/crypto";

export const metadata: Metadata = { title: "Einladung" };

export default async function InvitationPage({ params }: PageProps<"/einladung/[token]">) {
  const { token } = await params;
  const session = await getSessionUser();
  let invite: { email: string; role: string; workspaceName: string } | null = null;
  if (isAdminClientConfigured() && /^[A-Za-z0-9_-]{20,100}$/.test(token)) {
    // Vorschau über Token-Hash (Service-Role, da der Nutzer noch kein Mitglied ist)
    const { data } = await createSupabaseAdminClient()
      .from("workspace_invitations")
      .select("email, role, expires_at, accepted_at, revoked_at, workspace:workspaces(name)")
      .eq("token_hash", sha256Hex(token))
      .maybeSingle();
    if (data && !data.accepted_at && !data.revoked_at && new Date(data.expires_at) > new Date()) {
      invite = { email: data.email, role: data.role, workspaceName: data.workspace?.name ?? "Betrieb" };
    }
  }
  const next = `/einladung/${token}`;
  const wrongUser = session && invite && session.user.email.toLowerCase() !== invite.email.toLowerCase();

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-background px-4 py-10">
      <Logo />
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Users className="size-5 text-brand-accent" /> Einladung</CardTitle>
          {invite && (
            <CardDescription>
              Sie wurden als <strong>{ROLE_LABELS[invite.role as WorkspaceRole]}</strong> zu <strong>{invite.workspaceName}</strong> eingeladen
              ({invite.email}).
            </CardDescription>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {!invite ? (
            <Alert variant="destructive">
              <MailWarning />
              <AlertDescription>Diese Einladung ist ungültig, abgelaufen oder wurde bereits verwendet.</AlertDescription>
            </Alert>
          ) : !session ? (
            <div className="flex flex-col gap-2">
              <Button asChild><Link href={`/registrieren?next=${encodeURIComponent(next)}&email=${encodeURIComponent(invite.email)}`}>Konto erstellen und beitreten</Link></Button>
              <Button variant="outline" asChild><Link href={`/login?next=${encodeURIComponent(next)}`}>Mit bestehendem Konto anmelden</Link></Button>
            </div>
          ) : wrongUser ? (
            <Alert variant="warning">
              <AlertDescription>
                Sie sind als {session.user.email} angemeldet. Die Einladung gilt für {invite.email}. Bitte melden Sie sich mit dem richtigen Konto an.
              </AlertDescription>
            </Alert>
          ) : (
            <ActionButton className="w-full" action={acceptInvitationAction.bind(null, token)}>Einladung annehmen</ActionButton>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
