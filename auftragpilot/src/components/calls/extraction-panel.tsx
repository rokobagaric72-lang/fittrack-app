import { AlertTriangle, Bot, Sparkles, UserPlus } from "lucide-react";
import { ActionButton } from "@/components/shared/action-button";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TRADE, URGENCY } from "@/config/labels";
import { formatDateTime } from "@/lib/dates";
import type { ExtractionResult } from "@/integrations/llm/schema";
import { createLeadFromExtractionAction, runCallExtractionAction } from "@/server/actions/calls";

const FIELD_LABEL: Record<string, string> = {
  name: "Name",
  phone: "Telefon",
  email: "E-Mail",
  address: "Adresse",
  problem: "Anliegen",
  urgency: "Dringlichkeit",
  trade: "Gewerk",
};

export function ExtractionPanel({
  callId,
  extraction,
  hasText,
  hasLead,
  providerLabel,
  timeZone,
}: {
  callId: string;
  extraction: ExtractionResult | null;
  hasText: boolean;
  hasLead: boolean;
  providerLabel: string;
  timeZone: string;
}) {
  const run = runCallExtractionAction.bind(null, callId);
  const createLead = createLeadFromExtractionAction.bind(null, callId);
  const uncertain = new Set<string>(extraction?.uncertain_fields ?? []);
  const row = (label: string, key: string, value: string | null) => (
    <div className="grid grid-cols-[7rem_1fr] gap-2 py-1.5 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="flex flex-wrap items-center gap-1.5">
        {value ?? <span className="text-muted-foreground">nicht genannt</span>}
        {uncertain.has(key) && <Badge variant="warning">unsicher</Badge>}
      </dd>
    </div>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bot className="size-4 text-brand-accent" /> KI-Auswertung
        </CardTitle>
        <CardDescription>Methode: {providerLabel}. Ergebnisse sind Vorschläge und müssen geprüft werden.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!extraction ? (
          <>
            <p className="text-sm text-muted-foreground">
              Name, Telefonnummer, Anliegen, Adresse und Dringlichkeit aus der Zusammenfassung erkennen.
            </p>
            <ActionButton variant="outline" action={run} disabled={!hasText}>
              <Sparkles /> Angaben extrahieren
            </ActionButton>
            {!hasText && <p className="text-xs text-muted-foreground">Zuerst eine Gesprächszusammenfassung erfassen.</p>}
          </>
        ) : (
          <>
            {extraction.requires_human_review && (
              <Alert variant="warning">
                <AlertTriangle />
                <AlertDescription>
                  Menschliche Prüfung erforderlich
                  {extraction.urgency === "emergency" ? " – möglicher Notfall. Keine automatische Zusage." : "."}
                </AlertDescription>
              </Alert>
            )}
            <p className="rounded-md bg-muted/60 p-3 text-sm">{extraction.summary_de}</p>
            <dl className="divide-y">
              {row("Name", "name", extraction.caller_name)}
              {row("Telefon", "phone", extraction.phone)}
              {row("E-Mail", "email", extraction.email)}
              {row(
                "Adresse",
                "address",
                [extraction.street, [extraction.postal_code, extraction.city].filter(Boolean).join(" ")].filter(Boolean).join(", ") || null,
              )}
              {row("Gewerk", "trade", TRADE[extraction.trade])}
              <div className="grid grid-cols-[7rem_1fr] gap-2 py-1.5 text-sm">
                <dt className="text-muted-foreground">Dringlichkeit</dt>
                <dd><StatusBadge map={URGENCY} value={extraction.urgency} /></dd>
              </div>
            </dl>
            {extraction.emergency_indicators.length > 0 && (
              <p className="text-xs text-muted-foreground">Notfall-Hinweise: {extraction.emergency_indicators.join(", ")}</p>
            )}
            {extraction.uncertain_fields.length > 0 && (
              <p className="text-xs text-muted-foreground">
                Unsicher: {extraction.uncertain_fields.map((f) => FIELD_LABEL[f] ?? f).join(", ")}
              </p>
            )}
            {extraction.notes.map((n) => (
              <p key={n} className="text-xs text-muted-foreground">{n}</p>
            ))}
            <p className="text-xs text-muted-foreground">
              Erstellt {formatDateTime(extraction.extracted_at, timeZone)}
              {extraction.model ? ` · ${extraction.model}` : " · regelbasiert"}
            </p>
            <div className="flex flex-wrap gap-2">
              {!hasLead && (
                <ActionButton action={createLead}>
                  <UserPlus /> Lead aus Auswertung anlegen
                </ActionButton>
              )}
              <ActionButton variant="outline" action={run}>
                <Sparkles /> Neu auswerten
              </ActionButton>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
