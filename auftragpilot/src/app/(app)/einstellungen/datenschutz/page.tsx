import type { Metadata } from "next";
import { Download, ShieldCheck } from "lucide-react";
import { DangerZone } from "@/components/settings/danger-zone";
import { RetentionForm } from "@/components/settings/forms";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime } from "@/lib/dates";
import { deleteWorkspaceAction } from "@/server/actions/settings";
import { requireWorkspace } from "@/server/auth/context";
import { can } from "@/server/auth/permissions";

export const metadata: Metadata = { title: "Datenschutz" };

export default async function PrivacySettingsPage() {
  const ctx = await requireWorkspace();
  const owner = can(ctx.role, "data.export");
  const [{ data: w }, { data: logs }] = await Promise.all([
    ctx.supabase.from("workspaces").select("transcript_retention_days, data_retention_days").eq("id", ctx.workspace.id).single(),
    owner
      ? ctx.supabase.from("audit_logs").select("id, action, created_at, actor:profiles(full_name, email)").eq("workspace_id", ctx.workspace.id)
          .order("created_at", { ascending: false }).limit(30)
      : Promise.resolve({ data: [] as never[] }),
  ]);
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><ShieldCheck className="size-4 text-brand-accent" /> Aufbewahrung und Löschkonzept</CardTitle>
          <CardDescription>
            Abgelaufene Daten werden täglich automatisch gelöscht (Cron-Job). Gelesene Benachrichtigungen und das Webhook-Protokoll werden nach 90 Tagen entfernt.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RetentionForm canEdit={can(ctx.role, "workspace.update")}
            defaults={{ transcriptRetentionDays: String(w?.transcript_retention_days ?? 30), dataRetentionDays: String(w?.data_retention_days ?? 730) }} />
        </CardContent>
      </Card>

      {owner && (
        <Card>
          <CardHeader>
            <CardTitle>Datenexport</CardTitle>
            <CardDescription>Vollständiger Export aller Daten dieses Betriebs als JSON (Art. 20 DSGVO). Der Export wird im Audit-Log vermerkt.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" asChild><a href="/api/export" download><Download /> Export herunterladen</a></Button>
          </CardContent>
        </Card>
      )}

      {owner && (
        <Card>
          <CardHeader>
            <CardTitle>Audit-Log</CardTitle>
            <CardDescription>Wichtige Aktionen (ohne Inhaltsdaten).</CardDescription>
          </CardHeader>
          <CardContent>
            {(logs ?? []).length === 0 ? <p className="text-sm text-muted-foreground">Keine Einträge.</p> : (
              <ul className="divide-y text-sm">
                {(logs ?? []).map((l) => (
                  <li key={l.id} className="flex flex-wrap justify-between gap-2 py-2">
                    <code className="text-xs">{l.action}</code>
                    <span className="text-xs text-muted-foreground">{l.actor?.full_name || l.actor?.email || "System"} · {formatDateTime(l.created_at, ctx.workspace.timezone)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {can(ctx.role, "workspace.delete") && (
        <DangerZone
          title="Workspace löschen"
          description="Löscht den Betrieb mit allen Leads, Anrufen, Terminen, Angeboten und Einstellungen unwiderruflich. Erstellen Sie vorher einen Export."
          confirmValue={ctx.workspace.name}
          confirmLabel={`Zur Bestätigung „${ctx.workspace.name}“ eingeben`}
          buttonLabel="Workspace endgültig löschen"
          action={deleteWorkspaceAction}
        />
      )}
    </>
  );
}
