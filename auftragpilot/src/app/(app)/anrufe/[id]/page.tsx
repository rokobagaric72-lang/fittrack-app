import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock, Pencil, PhoneCall, Trash2, UserPlus } from "lucide-react";
import { CallStatusSelect, LinkLeadControl } from "@/components/calls/call-controls";
import { ExtractionPanel } from "@/components/calls/extraction-panel";
import { ActionButton } from "@/components/shared/action-button";
import { DemoBadge } from "@/components/shared/demo-badge";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CALLBACK_STATUS, CALL_OUTCOME, LEAD_STATUS } from "@/config/labels";
import { formatDateTime, formatDuration } from "@/lib/dates";
import { telHref } from "@/lib/format";
import type { ExtractionResult } from "@/integrations/llm/schema";
import { llmStatus } from "@/integrations/llm";
import { createLeadFromCallAction, deleteCallAction } from "@/server/actions/calls";
import { requireWorkspace } from "@/server/auth/context";
import { can } from "@/server/auth/permissions";
import { getCall } from "@/server/queries/calls";
import { leadOptions } from "@/server/queries/leads";

export const metadata: Metadata = { title: "Anruf" };

const SOURCE_LABEL: Record<string, string> = { manual: "Manuell erfasst", provider: "Telefonieanbieter", demo: "Demo" };

export default async function CallDetailPage({ params }: PageProps<"/anrufe/[id]">) {
  const { id } = await params;
  const ctx = await requireWorkspace();
  const data = await getCall(ctx, id);
  if (!data) notFound();
  const { call, callbacks } = data;
  const tz = ctx.workspace.timezone;
  const leads = call.lead ? [] : await leadOptions(ctx);
  const extraction = call.ai_extraction as unknown as ExtractionResult | null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="space-y-2">
          <Link href="/anrufe" className="text-sm text-muted-foreground hover:underline">← Alle Anrufe</Link>
          <h1 className="text-2xl font-semibold">{call.caller_name || call.caller_phone || "Unbekannter Anrufer"}</h1>
          <div className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
            <StatusBadge map={CALL_OUTCOME} value={call.outcome} />
            <DemoBadge show={call.is_demo} />
            <span>
              {call.direction === "inbound" ? "Eingehend" : "Ausgehend"} · {formatDateTime(call.started_at, tz)} Uhr
              {call.duration_seconds > 0 && ` · ${formatDuration(call.duration_seconds)}`} · {SOURCE_LABEL[call.source] ?? call.source}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CallStatusSelect id={call.id} status={call.status} />
          <Button variant="outline" asChild>
            <Link href={`/anrufe/${call.id}/bearbeiten`}><Pencil /> Bearbeiten</Link>
          </Button>
          {can(ctx.role, "calls.delete") && (
            <ActionButton variant="outline" className="text-destructive" action={deleteCallAction.bind(null, call.id)}
              redirectTo="/anrufe"
              confirm={{ title: "Anruf löschen?", description: "Der Anruf wird dauerhaft gelöscht.", confirmLabel: "Löschen", destructive: true }}>
              <Trash2 /> Löschen
            </ActionButton>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader><CardTitle>Gesprächszusammenfassung</CardTitle></CardHeader>
            <CardContent>
              {call.summary ? (
                <p className="text-sm whitespace-pre-wrap">{call.summary}</p>
              ) : (
                <p className="text-sm text-muted-foreground">Keine Zusammenfassung vorhanden.</p>
              )}
            </CardContent>
          </Card>
          {call.transcript && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  Transkript <Badge variant="muted"><Lock /> Einwilligung dokumentiert</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="max-h-96 overflow-y-auto text-sm whitespace-pre-wrap">{call.transcript}</p>
                <p className="mt-3 text-xs text-muted-foreground">
                  Wird gemäß Aufbewahrungsfrist automatisch gelöscht.
                </p>
              </CardContent>
            </Card>
          )}
          <ExtractionPanel
            callId={call.id}
            extraction={extraction}
            hasText={Boolean(call.summary || call.transcript)}
            hasLead={Boolean(call.lead)}
            providerLabel={llmStatus().label}
            timeZone={tz}
          />
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Anrufer</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>{call.caller_name ?? <span className="text-muted-foreground">Name unbekannt</span>}</p>
              {call.caller_phone && (
                <a href={telHref(call.caller_phone)} className="text-primary hover:underline">{call.caller_phone}</a>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Verknüpfter Lead</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {call.lead ? (
                <Link href={`/leads/${call.lead.id}`} className="flex items-center justify-between gap-2 rounded-md border p-3 text-sm hover:bg-muted">
                  <span className="font-medium">{call.lead.name}</span>
                  <StatusBadge map={LEAD_STATUS} value={call.lead.status} />
                </Link>
              ) : (
                <>
                  <LinkLeadControl callId={call.id} leads={leads} />
                  <ActionButton variant="secondary" className="w-full" action={createLeadFromCallAction.bind(null, call.id)}>
                    <UserPlus /> Neuen Lead aus Anruf anlegen
                  </ActionButton>
                </>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Rückrufe</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              {callbacks.length === 0 ? (
                <p className="text-muted-foreground">Kein Rückruf geplant.</p>
              ) : (
                <ul className="space-y-2">
                  {callbacks.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-2">
                      <span>{c.title}<span className="block text-xs text-muted-foreground">{formatDateTime(c.due_at, tz)}</span></span>
                      <StatusBadge map={CALLBACK_STATUS} value={c.status} />
                    </li>
                  ))}
                </ul>
              )}
              <Button variant="outline" size="sm" asChild className="w-full">
                <Link href={`/rueckrufe?neu=1&anruf=${call.id}${call.lead ? `&lead=${call.lead.id}` : ""}`}>
                  <PhoneCall /> Rückruf planen
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
