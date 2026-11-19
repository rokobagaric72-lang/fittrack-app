import type { Metadata } from "next";
import { Ban, ShieldCheck, ShieldOff, Unlock } from "lucide-react";
import { ActionButton } from "@/components/shared/action-button";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime } from "@/lib/dates";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { setPlatformAdminAction, setUserBlockedAction } from "@/server/actions/admin";
import { requirePlatformAdmin } from "@/server/admin/guard";

export const metadata: Metadata = { title: "Benutzer" };

export default async function AdminUsersPage() {
  const session = await requirePlatformAdmin();
  const admin = createSupabaseAdminClient();
  const [{ data: list }, { data: profiles }, { data: memberships }] = await Promise.all([
    admin.auth.admin.listUsers({ page: 1, perPage: 200 }),
    admin.from("profiles").select("id, full_name, is_platform_admin"),
    admin.from("workspace_members").select("user_id"),
  ]);
  const users = list?.users ?? [];
  const wsCount = new Map<string, number>();
  for (const m of memberships ?? []) wsCount.set(m.user_id, (wsCount.get(m.user_id) ?? 0) + 1);

  return (
    <div className="space-y-6">
      <PageHeader title="Benutzerverwaltung" description="Konten sperren/entsperren und Plattform-Admin-Rechte vergeben. Alle Aktionen werden protokolliert." />
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow><TableHead>Benutzer</TableHead><TableHead>Registriert</TableHead><TableHead>Letzte Anmeldung</TableHead><TableHead>Betriebe</TableHead><TableHead className="text-right">Aktionen</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => {
              const p = profiles?.find((x) => x.id === u.id);
              const banned = Boolean(u.banned_until && new Date(u.banned_until) > new Date());
              const self = u.id === session.user.id;
              return (
                <TableRow key={u.id}>
                  <TableCell>
                    <span className="font-medium">{p?.full_name ?? "—"}</span>
                    <span className="block text-xs text-muted-foreground">{u.email}</span>
                    <div className="mt-1 flex gap-1">
                      {p?.is_platform_admin && <Badge variant="danger">Admin</Badge>}
                      {banned && <Badge variant="warning">Gesperrt</Badge>}
                      {!u.email_confirmed_at && <Badge variant="muted">Unbestätigt</Badge>}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{formatDateTime(u.created_at)}</TableCell>
                  <TableCell className="text-sm">{u.last_sign_in_at ? formatDateTime(u.last_sign_in_at) : "—"}</TableCell>
                  <TableCell className="tabular">{wsCount.get(u.id) ?? 0}</TableCell>
                  <TableCell className="text-right">
                    {!self && (
                      <div className="flex justify-end gap-1">
                        <ActionButton size="sm" variant="ghost" action={setUserBlockedAction.bind(null, { userId: u.id, value: !banned })}
                          confirm={banned ? undefined : { title: "Benutzer sperren?", description: `${u.email} kann sich nicht mehr anmelden.`, confirmLabel: "Sperren", destructive: true }}>
                          {banned ? <><Unlock /> Entsperren</> : <><Ban /> Sperren</>}
                        </ActionButton>
                        <ActionButton size="sm" variant="ghost" action={setPlatformAdminAction.bind(null, { userId: u.id, value: !p?.is_platform_admin })}
                          confirm={{ title: p?.is_platform_admin ? "Admin-Recht entziehen?" : "Admin-Recht erteilen?", description: "Plattform-Admins sehen Betriebsübersichten und Benutzer aller Mandanten.", confirmLabel: "Bestätigen" }}>
                          {p?.is_platform_admin ? <><ShieldOff /> Admin entziehen</> : <><ShieldCheck /> Zum Admin</>}
                        </ActionButton>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
