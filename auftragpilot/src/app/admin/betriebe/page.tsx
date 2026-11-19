import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PLANS, SUBSCRIPTION_STATUS_LABEL, type PlanId } from "@/config/plans";
import { formatDate } from "@/lib/dates";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { monthStartIso } from "@/server/admin/stats";

export const metadata: Metadata = { title: "Betriebe" };

export default async function AdminWorkspacesPage() {
  const admin = createSupabaseAdminClient();
  const monthStart = monthStartIso();
  const [{ data: workspaces }, { data: usage }, { data: integrations }] = await Promise.all([
    admin.from("workspaces").select("id, name, city, created_at, subscription:subscriptions(plan, status, livemode), members:workspace_members(count)")
      .order("created_at", { ascending: false }).limit(500),
    admin.from("usage_records").select("workspace_id, metric").gte("occurred_at", monthStart).limit(100_000),
    admin.from("integrations").select("workspace_id, kind, status").eq("kind", "telephony"),
  ]);
  const use = new Map<string, { call: number; lead: number }>();
  for (const u of usage ?? []) {
    const e = use.get(u.workspace_id) ?? { call: 0, lead: 0 };
    if (u.metric === "call" || u.metric === "lead") e[u.metric]++;
    use.set(u.workspace_id, e);
  }
  return (
    <div className="space-y-6">
      <PageHeader title="Registrierte Betriebe" description={`${workspaces?.length ?? 0} Betriebe · Nutzung im laufenden Monat`} />
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Betrieb</TableHead><TableHead>Registriert</TableHead><TableHead>Nutzer</TableHead>
              <TableHead>Tarif / Status</TableHead><TableHead>Telefonie</TableHead><TableHead className="text-right">Anrufe / Leads</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(workspaces ?? []).map((w) => {
              const sub = Array.isArray(w.subscription) ? w.subscription[0] : w.subscription;
              const u = use.get(w.id) ?? { call: 0, lead: 0 };
              const members = (w.members as unknown as { count: number }[])?.[0]?.count ?? 0;
              return (
                <TableRow key={w.id}>
                  <TableCell><span className="font-medium">{w.name}</span><span className="block text-xs text-muted-foreground">{w.city ?? "—"}</span></TableCell>
                  <TableCell>{formatDate(w.created_at)}</TableCell>
                  <TableCell className="tabular">{members}</TableCell>
                  <TableCell>
                    {sub ? <>{PLANS[sub.plan as PlanId]?.name} <Badge variant="muted">{SUBSCRIPTION_STATUS_LABEL[sub.status] ?? sub.status}</Badge></> : "—"}
                  </TableCell>
                  <TableCell>{integrations?.find((i) => i.workspace_id === w.id)?.status ?? "—"}</TableCell>
                  <TableCell className="text-right tabular">{u.call} / {u.lead}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
