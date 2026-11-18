import type { Metadata } from "next";
import { Bot, Info } from "lucide-react";
import { AssistantForm } from "@/components/assistant/assistant-form";
import { TelephonyCard } from "@/components/assistant/telephony-card";
import { PageHeader } from "@/components/shared/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { publicEnv } from "@/lib/env";
import { formatDateTime } from "@/lib/dates";
import { isAdminClientConfigured } from "@/lib/supabase/admin";
import { llmStatus } from "@/integrations/llm";
import { listTelephonyProviders } from "@/integrations/telephony/providers";
import { requireWorkspace } from "@/server/auth/context";
import { can } from "@/server/auth/permissions";
import { isEncryptionConfigured } from "@/server/crypto";
import type { AssistantInput } from "@/validation/assistant";

export const metadata: Metadata = { title: "KI-Telefonassistent" };

const MODE_LABEL: Record<string, { label: string; variant: "muted" | "warning" | "success" }> = {
  off: { label: "Aus", variant: "muted" },
  demo: { label: "Demo", variant: "warning" },
  live: { label: "Live", variant: "success" },
};

const EVENT_STATUS: Record<string, { label: string; variant: "success" | "danger" | "warning" | "muted" }> = {
  processed: { label: "Verarbeitet", variant: "success" },
  failed: { label: "Fehlgeschlagen", variant: "danger" },
  rejected: { label: "Abgelehnt", variant: "danger" },
  received: { label: "Empfangen", variant: "muted" },
};

export default async function AssistantPage() {
  const ctx = await requireWorkspace();
  const canManage = can(ctx.role, "assistant.manage");
  const [{ data: s }, { data: tel }, { data: events }] = await Promise.all([
    ctx.supabase.from("assistant_settings").select("*").eq("workspace_id", ctx.workspace.id).single(),
    ctx.supabase.from("integrations").select("*").eq("workspace_id", ctx.workspace.id).eq("kind", "telephony").single(),
    canManage
      ? ctx.supabase.from("webhook_events").select("id, event_type, status, error_message, received_at, attempts")
          .eq("workspace_id", ctx.workspace.id).eq("source", "telephony").order("received_at", { ascending: false }).limit(15)
      : Promise.resolve({ data: [] as never[] }),
  ]);
  if (!s || !tel) throw new Error("assistant_settings_missing");
  const llm = llmStatus();
  const mode = MODE_LABEL[s.mode] ?? MODE_LABEL.off;
  const faqs = Array.isArray(s.faqs) ? (s.faqs as { question: string; answer: string }[]) : [];

  const defaults: AssistantInput = {
    businessName: s.business_name ?? ctx.workspace.name,
    greeting: s.greeting ?? "",
    aiDisclosure: s.ai_disclosure,
    language: s.language as AssistantInput["language"],
    behavior: s.behavior ?? "",
    emergencyRules: s.emergency_rules ?? "",
    emergencyKeywords: s.emergency_keywords.join(", "),
    escalationPhone: s.escalation_phone ?? "",
    notifyOnEmergency: s.notify_on_emergency,
    recordTranscripts: s.record_transcripts,
    mode: s.mode as AssistantInput["mode"],
    faqs: faqs.map((f) => ({ question: String(f.question ?? ""), answer: String(f.answer ?? "") })),
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="KI-Telefonassistent"
        description="Konfiguration für die Annahme von Anrufen durch einen externen Telefonie- bzw. Voice-AI-Anbieter."
        actions={<Badge variant={mode.variant} className="px-2.5 py-1 text-sm">Modus: {mode.label}</Badge>}
      />
      <Alert variant="info">
        <Info />
        <AlertTitle>Ehrlicher Status</AlertTitle>
        <AlertDescription>
          AuftragPilot AI nimmt selbst keine Telefonate entgegen. Anrufe werden erst automatisch erfasst, wenn ein
          Telefonieanbieter über den signierten Webhook angebunden ist und der Status „Verbunden“ lautet.
          {tel.status !== "connected" && " Aktuell ist kein Anbieter verbunden."}
        </AlertDescription>
      </Alert>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <AssistantForm defaults={defaults} canManage={canManage} telephonyStatus={tel.status} telephonyProvider={tel.provider} />
        <div className="space-y-6">
          <TelephonyCard
            canManage={can(ctx.role, "integrations.manage")}
            infrastructureReady={isAdminClientConfigured() && isEncryptionConfigured()}
            status={tel.status}
            provider={tel.provider}
            providers={listTelephonyProviders().map((p) => ({ id: p.id, label: p.label, description: p.description }))}
            webhookUrl={`${publicEnv.appUrl}/api/webhooks/telephony/${tel.id}`}
            configUrl={`${publicEnv.appUrl}/api/integrations/telephony/${tel.id}/config`}
            secretHint={tel.secret_hint}
            lastEventAt={tel.last_event_at}
            lastError={tel.last_error_message}
          />
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Bot className="size-4 text-brand-accent" /> KI-Auswertung</CardTitle>
              <CardDescription>Extraktion von Name, Telefonnummer, Anliegen, Adresse und Dringlichkeit.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>
                Methode: <span className="font-medium">{llm.label}</span>
              </p>
              <p className="text-muted-foreground">
                {llm.configured
                  ? "Gesprächsinhalte werden zur Auswertung an Anthropic übermittelt (Auftragsverarbeitung prüfen)."
                  : "Ohne LLM-Schlüssel arbeitet die Auswertung regelbasiert und lokal. Ergebnisse sind einfacher, aber nachvollziehbar."}
              </p>
            </CardContent>
          </Card>
          {canManage && (
            <Card>
              <CardHeader>
                <CardTitle>Webhook-Protokoll</CardTitle>
                <CardDescription>Letzte Ereignisse (ohne Inhalte, nur Status).</CardDescription>
              </CardHeader>
              <CardContent>
                {(events ?? []).length === 0 ? (
                  <p className="text-sm text-muted-foreground">Noch keine Ereignisse empfangen.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow><TableHead>Zeit</TableHead><TableHead>Status</TableHead></TableRow>
                    </TableHeader>
                    <TableBody>
                      {(events ?? []).map((e) => (
                        <TableRow key={e.id}>
                          <TableCell className="text-xs">
                            {formatDateTime(e.received_at, ctx.workspace.timezone)}
                            <span className="block text-muted-foreground">{e.event_type ?? "—"}{e.attempts > 1 ? ` · ${e.attempts} Versuche` : ""}</span>
                            {e.error_message && <span className="block text-destructive">{e.error_message}</span>}
                          </TableCell>
                          <TableCell><Badge variant={EVENT_STATUS[e.status]?.variant ?? "muted"}>{EVENT_STATUS[e.status]?.label ?? e.status}</Badge></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
