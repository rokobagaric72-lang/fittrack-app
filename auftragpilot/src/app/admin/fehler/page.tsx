import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime } from "@/lib/dates";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Integrationsfehler" };

export default async function AdminErrorsPage() {
  const admin = createSupabaseAdminClient();
  const [{ data: events }, { data: broken }] = await Promise.all([
    admin.from("webhook_events").select("id, source, provider, event_type, status, error_message, attempts, received_at, workspace:workspaces(name)")
      .in("status", ["failed", "rejected"]).order("received_at", { ascending: false }).limit(100),
    admin.from("integrations").select("id, kind, provider, last_error_at, last_error_message, workspace:workspaces(name)")
      .eq("status", "error").order("last_error_at", { ascending: false }),
  ]);
  return (
    <div className="space-y-6">
      <PageHeader title="Integrationsfehler" description="Fehlgeschlagene und abgelehnte Webhooks sowie Integrationen im Fehlerstatus." />
      <Card>
        <CardHeader><CardTitle>Integrationen mit Fehler ({broken?.length ?? 0})</CardTitle></CardHeader>
        <CardContent>
          {(broken ?? []).length === 0 ? <p className="text-sm text-muted-foreground">Keine.</p> : (
            <ul className="divide-y text-sm">
              {(broken ?? []).map((i) => (
                <li key={i.id} className="py-2">
                  <span className="font-medium">{i.workspace?.name}</span> · {i.kind}/{i.provider}
                  <span className="block text-xs text-muted-foreground">{i.last_error_at && formatDateTime(i.last_error_at)} – {i.last_error_message}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <Card className="py-0">
        <Table>
          <TableHeader><TableRow><TableHead>Zeit</TableHead><TableHead>Quelle</TableHead><TableHead>Betrieb</TableHead><TableHead>Status</TableHead><TableHead>Fehler</TableHead></TableRow></TableHeader>
          <TableBody>
            {(events ?? []).length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Keine Fehler.</TableCell></TableRow>}
            {(events ?? []).map((e) => (
              <TableRow key={e.id}>
                <TableCell className="text-sm whitespace-nowrap">{formatDateTime(e.received_at)}</TableCell>
                <TableCell className="text-sm">{e.source}/{e.provider}<span className="block text-xs text-muted-foreground">{e.event_type ?? "—"}</span></TableCell>
                <TableCell className="text-sm">{e.workspace?.name ?? "—"}</TableCell>
                <TableCell><Badge variant="danger">{e.status}</Badge>{e.attempts > 1 && <span className="ml-1 text-xs">×{e.attempts}</span>}</TableCell>
                <TableCell className="max-w-xs text-xs text-muted-foreground">{e.error_message}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
