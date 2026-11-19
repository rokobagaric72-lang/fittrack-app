import { CheckCircle2, XCircle } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SUBSCRIPTION_STATUS_LABEL } from "@/config/plans";
import { isSupabaseConfigured } from "@/lib/env";
import { loadAdminOverview } from "@/server/admin/stats";
import { isEmailConfigured } from "@/integrations/email/resend";
import { llmStatus } from "@/integrations/llm";
import { stripeStatus } from "@/integrations/stripe/config";
import { isEncryptionConfigured } from "@/server/crypto";
import { serverEnv } from "@/server/env";
import { AlertTriangle, Building2, Phone, Users } from "lucide-react";

export default async function AdminOverviewPage() {
  const o = await loadAdminOverview();
  const stripe = stripeStatus();
  const checks: [string, boolean, string][] = [
    ["Datenbank erreichbar", o.dbOk, o.dbOk ? `${o.dbMs} ms` : "Fehler"],
    ["Supabase-Konfiguration", isSupabaseConfigured(), "URL & Anon-Key"],
    ["Verschlüsselungsschlüssel", isEncryptionConfigured(), "APP_ENCRYPTION_KEY"],
    ["Cron-Secret", Boolean(serverEnv().CRON_SECRET), "CRON_SECRET"],
    ["E-Mail (Resend)", isEmailConfigured(), "optional"],
    ["Stripe", stripe.state === "test" || stripe.state === "live", stripe.state],
    ["LLM", llmStatus().configured, llmStatus().label],
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Plattform-Übersicht" description="Aggregierte Kennzahlen – ohne Kundendaten der Betriebe." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Betriebe" value={o.workspaces} icon={Building2} href="/admin/betriebe" />
        <StatCard label="Benutzer" value={o.users} icon={Users} href="/admin/benutzer" />
        <StatCard label="Anrufe / Leads (Monat)" value={`${o.calls} / ${o.leads}`} icon={Phone} />
        <StatCard label="Webhook-Fehler (7 Tage)" value={o.failedWebhooks} icon={AlertTriangle} href="/admin/fehler" tone={o.failedWebhooks > 0 ? "warning" : "default"} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Abonnementstatus</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            {Object.keys(o.byStatus).length === 0 ? <p className="text-muted-foreground">Keine Abonnements.</p> :
              Object.entries(o.byStatus).map(([s, n]) => (
                <div key={s} className="flex justify-between"><span>{SUBSCRIPTION_STATUS_LABEL[s] ?? s}</span><span className="font-medium tabular">{n}</span></div>
              ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Systemstatus</CardTitle><CardDescription>Konfigurationsprüfung dieser Instanz.</CardDescription></CardHeader>
          <CardContent className="space-y-2 text-sm">
            {checks.map(([label, ok, detail]) => (
              <div key={label} className="flex items-center gap-2">
                {ok ? <CheckCircle2 className="size-4 text-success" /> : <XCircle className="size-4 text-muted-foreground" />}
                <span className="flex-1">{label}</span>
                <span className="text-xs text-muted-foreground">{detail}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
