import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth";
import { PageHeader } from "@/components/admin/page-header";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { Badge, Card, SectionTitle } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/form";
import { createStaffAction, setBlockedAction, setPasswordAction, setRoleAction } from "@/lib/actions/admin";
import { formatRelative } from "@/lib/format";
import { ROLE_LABEL } from "@/lib/messages";

export const metadata = { title: "Admin · Team & Rollen" };

const PERMISSIONS: [string, boolean, boolean, boolean][] = [
  ["Eigene Stempelkarte & QR-Code", true, true, true],
  ["Kunden-QR-Codes scannen", false, true, true],
  ["Stempel vergeben (mit Scan)", false, true, true],
  ["Prämien einlösen (mit Scan)", false, true, true],
  ["Dashboard & Statistiken", false, false, true],
  ["Kunden verwalten, sperren", false, false, true],
  ["Stempel manuell korrigieren", false, false, true],
  ["Belohnungen, Aktionen, Einstellungen", false, false, true],
  ["Team & Rollen verwalten", false, false, true],
  ["Audit-Log einsehen", false, false, true],
];

export default async function StaffAdminPage() {
  const session = await requireAdmin();
  const { data: team } = await createAdminClient()
    .from("profiles")
    .select("id, full_name, email, role, is_blocked, last_visit_at, created_at")
    .in("role", ["staff", "admin"])
    .order("role")
    .order("full_name");
  const { data: activity } = await createAdminClient()
    .from("audit_log")
    .select("actor_id, created_at")
    .eq("action", "stamp.awarded")
    .order("created_at", { ascending: false })
    .limit(500);
  const lastAction = new Map<string, string>();
  for (const a of activity ?? []) if (a.actor_id && !lastAction.has(a.actor_id)) lastAction.set(a.actor_id, a.created_at);

  return (
    <>
      <PageHeader eyebrow="Zugänge" title="Team & Rollen" />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
          {(team ?? []).map((m) => (
            <Card key={m.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/admin/kunden/${m.id}`} className="font-display text-xl font-semibold hover:underline">
                    {m.full_name || m.email}
                  </Link>
                  <div className="text-sm text-coffee-800/60">{m.email}</div>
                  <div className="mt-1 text-xs text-coffee-800/55">Letzte Stempelvergabe: {formatRelative(lastAction.get(m.id) ?? null)}</div>
                </div>
                <div className="flex gap-2">
                  <Badge tone={m.role === "admin" ? "dark" : "gold"}>{ROLE_LABEL[m.role]}</Badge>
                  {m.is_blocked && <Badge tone="danger">Gesperrt</Badge>}
                  {m.id === session.userId && <Badge>Sie</Badge>}
                </div>
              </div>
              {m.id !== session.userId && (
                <div className="mt-4 grid gap-3 border-t border-sand-300/60 pt-4 sm:grid-cols-3">
                  <ActionForm action={setRoleAction} confirm="Rolle wirklich ändern?">
                    <input type="hidden" name="userId" value={m.id} />
                    <Select name="role" defaultValue={m.role} aria-label="Rolle" className="h-10 text-sm">
                      <option value="staff">Mitarbeiter</option>
                      <option value="admin">Administrator</option>
                      <option value="customer">Kein Teamzugang</option>
                    </Select>
                    <SubmitButton variant="secondary">Rolle setzen</SubmitButton>
                  </ActionForm>
                  <ActionForm action={setPasswordAction} resetOnSuccess>
                    <input type="hidden" name="userId" value={m.id} />
                    <Input name="password" type="password" placeholder="Neues Passwort" minLength={10} autoComplete="new-password" className="h-10 text-sm" />
                    <SubmitButton variant="secondary">Passwort setzen</SubmitButton>
                  </ActionForm>
                  <ActionForm action={setBlockedAction} confirm={m.is_blocked ? undefined : "Zugang sperren?"}>
                    <input type="hidden" name="userId" value={m.id} />
                    <input type="hidden" name="blocked" value={m.is_blocked ? "false" : "true"} />
                    <input type="hidden" name="reason" value="Teamzugang gesperrt" />
                    <SubmitButton variant={m.is_blocked ? "secondary" : "danger"}>{m.is_blocked ? "Entsperren" : "Zugang sperren"}</SubmitButton>
                  </ActionForm>
                </div>
              )}
            </Card>
          ))}
        </div>

        <div className="space-y-6">
          <Card>
            <SectionTitle eyebrow="Neu" title="Teamzugang anlegen" />
            <ActionForm action={createStaffAction} resetOnSuccess>
              <Field label="Name" htmlFor="sn"><Input id="sn" name="full_name" required /></Field>
              <Field label="E-Mail" htmlFor="se"><Input id="se" name="email" type="email" required /></Field>
              <Field label="Startpasswort" htmlFor="sp" hint="Mind. 10 Zeichen. Bitte persönlich übergeben.">
                <Input id="sp" name="password" type="password" minLength={10} required autoComplete="new-password" />
              </Field>
              <Field label="Rolle" htmlFor="sr">
                <Select id="sr" name="role" defaultValue="staff">
                  <option value="staff">Mitarbeiter</option>
                  <option value="admin">Administrator</option>
                </Select>
              </Field>
              <SubmitButton>Zugang anlegen</SubmitButton>
            </ActionForm>
          </Card>

          <Card>
            <SectionTitle eyebrow="Übersicht" title="Berechtigungen" />
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-coffee-800/60">
                  <th className="pb-2 font-semibold">Recht</th>
                  <th className="pb-2 text-center font-semibold">Kunde</th>
                  <th className="pb-2 text-center font-semibold">Team</th>
                  <th className="pb-2 text-center font-semibold">Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-300/50">
                {PERMISSIONS.map(([label, ...roles]) => (
                  <tr key={label}>
                    <td className="py-1.5 pr-2">{label}</td>
                    {roles.map((ok, i) => (
                      <td key={i} className="py-1.5 text-center" aria-label={ok ? "ja" : "nein"}>
                        {ok ? <span className="font-bold text-success-600">✓</span> : <span className="text-coffee-800/30">–</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      </div>
    </>
  );
}
