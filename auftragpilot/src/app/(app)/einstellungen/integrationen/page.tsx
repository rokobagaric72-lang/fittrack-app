import type { Metadata } from "next";
import Link from "next/link";
import { Bot, CalendarDays, CreditCard, Mail, Phone, Workflow } from "lucide-react";
import { N8nCard } from "@/components/settings/n8n-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { INTEGRATION_STATUS } from "@/config/labels";
import { isAdminClientConfigured } from "@/lib/supabase/admin";
import { isEmailConfigured } from "@/integrations/email/resend";
import { llmStatus } from "@/integrations/llm";
import { stripeStatus } from "@/integrations/stripe/config";
import { requireWorkspace } from "@/server/auth/context";
import { can } from "@/server/auth/permissions";
import { isEncryptionConfigured } from "@/server/crypto";
import type { N8nInput } from "@/validation/assistant";

export const metadata: Metadata = { title: "Integrationen" };

function Row({ icon: Icon, title, description, badge, children }: {
  icon: React.ComponentType<{ className?: string }>; title: string; description: string; badge: React.ReactNode; children?: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Icon className="size-4 text-brand-accent" /> {title}</CardTitle>
        <CardDescription>{description}</CardDescription>
        <CardAction>{badge}</CardAction>
      </CardHeader>
      {children && <CardContent>{children}</CardContent>}
    </Card>
  );
}

export default async function IntegrationsPage() {
  const ctx = await requireWorkspace();
  const manage = can(ctx.role, "integrations.manage");
  const { data: integrations } = await ctx.supabase.from("integrations").select("*").eq("workspace_id", ctx.workspace.id);
  const tel = integrations?.find((i) => i.kind === "telephony");
  const n8n = integrations?.find((i) => i.kind === "n8n");
  const n8nConfig = (n8n?.config ?? {}) as { webhook_url?: string; events?: N8nInput["events"] };
  const stripe = stripeStatus();
  const llm = llmStatus();
  const email = isEmailConfigured();

  return (
    <>
      <Alert variant="info">
        <AlertDescription>
          Integrationen gelten erst als „Verbunden“, wenn eine echte Verbindung erfolgreich getestet wurde. Schlüssel werden ausschließlich
          serverseitig gespeichert (Umgebungsvariablen bzw. verschlüsselt in der Datenbank).
        </AlertDescription>
      </Alert>

      <Row icon={Phone} title="Telefonie" description="Eingehende Anrufereignisse per signiertem Webhook."
        badge={<StatusBadge map={INTEGRATION_STATUS} value={tel?.status ?? "not_connected"} />}>
        <Button variant="outline" size="sm" asChild><Link href="/assistent">Im KI-Telefonassistent verwalten</Link></Button>
      </Row>

      <Row icon={Workflow} title="n8n-Automatisierung" description="Sendet signierte Ereignisse (nur IDs und Status, keine Kundendaten) an Ihren n8n-Workflow."
        badge={<StatusBadge map={INTEGRATION_STATUS} value={n8n?.status ?? "not_connected"} />}>
        {n8n?.last_error_message && <p className="mb-3 text-sm text-destructive">Letzter Fehler: {n8n.last_error_message}</p>}
        {manage ? (
          <N8nCard status={n8n?.status ?? "not_connected"} ready={isAdminClientConfigured() && isEncryptionConfigured()}
            defaults={{ webhookUrl: n8nConfig.webhook_url ?? "", events: n8nConfig.events ?? ["lead.created", "call.received"] }} />
        ) : <p className="text-sm text-muted-foreground">Nur Inhaber können Integrationen konfigurieren.</p>}
      </Row>

      <Row icon={Bot} title="KI-Auswertung (LLM)" description="Strukturierte Extraktion aus Anrufzusammenfassungen."
        badge={<Badge variant={llm.configured ? "success" : "muted"}>{llm.configured ? "Verbunden (Server-Konfiguration)" : "Nicht verbunden"}</Badge>}>
        <p className="text-sm text-muted-foreground">
          {llm.configured ? `Aktiv: ${llm.label}.` : "Ohne LLM_PROVIDER=anthropic und ANTHROPIC_API_KEY wird regelbasiert ausgewertet – die App bleibt voll nutzbar."}
        </p>
      </Row>

      <Row icon={Mail} title="E-Mail (Resend)" description="Einladungen und Benachrichtigungen – nur nach Zustimmung der Empfänger."
        badge={<Badge variant={email ? "info" : "muted"}>{email ? "Konfiguriert" : "Nicht verbunden"}</Badge>}>
        <p className="text-sm text-muted-foreground">{email ? "RESEND_API_KEY und EMAIL_FROM sind gesetzt." : "RESEND_API_KEY und EMAIL_FROM fehlen. Einladungen werden als Link angezeigt."}</p>
      </Row>

      <Row icon={CreditCard} title="Zahlungen (Stripe)" description="Abonnements über Stripe Checkout und Kundenportal."
        badge={
          <Badge variant={stripe.state === "test" ? "warning" : stripe.state === "live" ? "success" : stripe.state === "blocked_live" ? "danger" : "muted"}>
            {stripe.state === "test" ? "Testmodus" : stripe.state === "live" ? "Live" : stripe.state === "blocked_live" ? "Live blockiert" : "Nicht verbunden"}
          </Badge>
        }>
        <p className="text-sm text-muted-foreground">
          {stripe.state === "not_configured" && "STRIPE_SECRET_KEY fehlt. Abonnements können nicht abgeschlossen werden."}
          {stripe.state === "blocked_live" && stripe.reason}
          {(stripe.state === "test" || stripe.state === "live") &&
            `Webhook-Secret: ${stripe.webhookConfigured ? "gesetzt" : "fehlt"} · Preis-IDs: ${stripe.pricesConfigured ? "vollständig" : "unvollständig"}.`}
        </p>
      </Row>

      <Row icon={CalendarDays} title="Kalender" description="Synchronisation bestätigter Termine mit Google, Microsoft 365 oder CalDAV."
        badge={<Badge variant="muted">Geplante Erweiterung</Badge>}>
        <p className="text-sm text-muted-foreground">Noch nicht verfügbar. Die Adapter-Schnittstelle ist vorbereitet (siehe docs/INTEGRATIONEN.md).</p>
      </Row>
    </>
  );
}
