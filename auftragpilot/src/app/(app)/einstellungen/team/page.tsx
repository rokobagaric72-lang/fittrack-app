import type { Metadata } from "next";
import { ShieldCheck, Trash2, X } from "lucide-react";
import { InviteForm } from "@/components/settings/forms";
import { ActionButton } from "@/components/shared/action-button";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PLANS, type PlanId } from "@/config/plans";
import { formatDate } from "@/lib/dates";
import { isEmailConfigured } from "@/integrations/email/resend";
import { changeMemberRoleAction, removeMemberAction, revokeInvitationAction } from "@/server/actions/settings";
import { requireWorkspace } from "@/server/auth/context";
import { can, ROLE_LABELS } from "@/server/auth/permissions";
import { listMembers } from "@/server/queries/members";

export const metadata: Metadata = { title: "Team & Rollen" };

const PERMISSIONS: [string, boolean, boolean][] = [
  ["Leads, Anrufe, Termine, Rückrufe, Angebote bearbeiten", true, true],
  ["Leads, Angebote und Anrufe löschen", true, false],
  ["Unternehmensprofil & Öffnungszeiten ändern", true, false],
  ["Mitarbeiter einladen und Rollen vergeben", true, false],
  ["Telefonassistent & Integrationen konfigurieren", true, false],
  ["Abonnement verwalten", true, false],
  ["Datenexport, Audit-Log, Workspace löschen", true, false],
];

export default async function TeamPage() {
  const ctx = await requireWorkspace();
  const manage = can(ctx.role, "members.manage");
  const [members, { data: invites }, { data: sub }] = await Promise.all([
    listMembers(ctx),
    manage
      ? ctx.supabase.from("workspace_invitations").select("id, email, role, expires_at, created_at").eq("workspace_id", ctx.workspace.id)
          .is("accepted_at", null).is("revoked_at", null).gt("expires_at", new Date().toISOString()).order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as never[] }),
    ctx.supabase.from("subscriptions").select("plan").eq("workspace_id", ctx.workspace.id).single(),
  ]);
  const seats = PLANS[(sub?.plan ?? "starter") as PlanId].limits.seats;
  const ownerCount = members.filter((m) => m.role === "owner").length;

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Mitglieder</CardTitle>
          <CardDescription>{members.length} von {seats} Nutzern im aktuellen Tarif.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Rolle</TableHead>{manage && <TableHead className="text-right">Aktionen</TableHead>}</TableRow></TableHeader>
            <TableBody>
              {members.map((m) => {
                const lastOwner = m.role === "owner" && ownerCount <= 1;
                return (
                  <TableRow key={m.userId}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar name={m.name} />
                        <div className="min-w-0">
                          <p className="truncate font-medium">{m.name}{m.userId === ctx.user.id && <span className="text-muted-foreground"> (Sie)</span>}</p>
                          <p className="truncate text-xs text-muted-foreground">{m.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell><Badge variant={m.role === "owner" ? "default" : "secondary"}>{ROLE_LABELS[m.role]}</Badge></TableCell>
                    {manage && (
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          {!lastOwner && (
                            <ActionButton size="sm" variant="ghost"
                              action={changeMemberRoleAction.bind(null, { userId: m.userId, role: m.role === "owner" ? "member" : "owner" })}>
                              <ShieldCheck /> {m.role === "owner" ? "Zu Mitarbeiter" : "Zu Inhaber"}
                            </ActionButton>
                          )}
                          {m.userId !== ctx.user.id && !lastOwner && (
                            <ActionButton size="icon-sm" variant="ghost" aria-label={`${m.name} entfernen`} action={removeMemberAction.bind(null, m.userId)}
                              confirm={{ title: "Mitglied entfernen?", description: `${m.name} verliert sofort den Zugriff auf diesen Betrieb.`, confirmLabel: "Entfernen", destructive: true }}>
                              <Trash2 />
                            </ActionButton>
                          )}
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {manage && <InviteForm emailConfigured={isEmailConfigured()} />}

      {manage && (invites ?? []).length > 0 && (
        <Card>
          <CardHeader><CardTitle>Offene Einladungen</CardTitle></CardHeader>
          <CardContent className="divide-y">
            {(invites ?? []).map((i) => (
              <div key={i.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span>{i.email} · {ROLE_LABELS[i.role as "owner" | "member"]} <span className="text-muted-foreground">· gültig bis {formatDate(i.expires_at, ctx.workspace.timezone)}</span></span>
                <ActionButton size="sm" variant="ghost" action={revokeInvitationAction.bind(null, i.id)}><X /> Zurückziehen</ActionButton>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Rollen und Rechte</CardTitle>
          <CardDescription>Wird serverseitig und zusätzlich in der Datenbank (Row Level Security) durchgesetzt.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Recht</TableHead><TableHead className="text-center">Inhaber</TableHead><TableHead className="text-center">Mitarbeiter</TableHead></TableRow></TableHeader>
            <TableBody>
              {PERMISSIONS.map(([label, owner, member]) => (
                <TableRow key={label}>
                  <TableCell>{label}</TableCell>
                  <TableCell className="text-center">{owner ? "✓" : "–"}</TableCell>
                  <TableCell className="text-center">{member ? "✓" : "–"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
