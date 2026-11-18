"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, KeyRound, Loader2, PhoneIncoming, PhoneMissed, Siren, Unplug } from "lucide-react";
import { toast } from "sonner";
import { CopyField } from "@/components/shared/copy-field";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { INTEGRATION_STATUS } from "@/config/labels";
import type { ActionResult } from "@/lib/action-result";
import {
  configureTelephonyAction,
  disconnectTelephonyAction,
  rotateTelephonySecretAction,
  sendDemoCallAction,
  type SecretReveal,
} from "@/server/actions/integrations";

export type TelephonyCardProps = {
  canManage: boolean;
  infrastructureReady: boolean;
  status: string;
  provider: string;
  providers: { id: string; label: string; description: string }[];
  webhookUrl: string;
  configUrl: string;
  secretHint: string | null;
  lastEventAt: string | null;
  lastError: string | null;
};

export function TelephonyCard(p: TelephonyCardProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [provider, setProvider] = useState(p.provider === "none" ? "demo" : p.provider);
  const [reveal, setReveal] = useState<SecretReveal | null>(null);
  const configured = p.status !== "not_connected";

  function run<T>(fn: () => Promise<ActionResult<T>>, onData?: (d: T) => void) {
    startTransition(async () => {
      const r = await fn();
      if (r.ok) {
        if (r.message) toast.success(r.message);
        if (r.data && onData) onData(r.data);
        router.refresh();
      } else toast.error(r.error);
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Telefonie-Anbindung</CardTitle>
        <CardDescription>Eingehende Anrufereignisse eines externen Telefonieanbieters per signiertem Webhook.</CardDescription>
        <CardAction>
          <StatusBadge map={INTEGRATION_STATUS} value={p.status} />
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-4">
        {!p.infrastructureReady && (
          <Alert variant="warning">
            <AlertTriangle />
            <AlertDescription>
              Server-Konfiguration unvollständig: SUPABASE_SERVICE_ROLE_KEY und APP_ENCRYPTION_KEY werden benötigt.
            </AlertDescription>
          </Alert>
        )}
        {p.status === "demo" && (
          <Alert variant="warning">
            <AlertTitle>Demo-Modus – keine echte Telefonie</AlertTitle>
            <AlertDescription>
              Es werden nur simulierte Anrufe verarbeitet. Kunden können den Assistenten nicht anrufen.
            </AlertDescription>
          </Alert>
        )}
        {p.status === "configured" && (
          <Alert variant="info">
            <AlertDescription>
              Konfiguriert, aber noch nicht verbunden: Es ist noch kein gültig signiertes Ereignis eingegangen.
            </AlertDescription>
          </Alert>
        )}
        {p.lastError && (
          <Alert variant="destructive">
            <AlertTriangle />
            <AlertDescription>Letzter Fehler: {p.lastError}</AlertDescription>
          </Alert>
        )}

        {reveal && (
          <Alert variant="success">
            <KeyRound />
            <AlertTitle>Signatur-Secret – wird nur jetzt angezeigt</AlertTitle>
            <AlertDescription className="w-full">
              <p>Hinterlegen Sie das Secret beim Anbieter bzw. in n8n. Es wird verschlüsselt gespeichert und kann nicht erneut angezeigt werden.</p>
              <div className="w-full"><CopyField value={reveal.secret} label="Secret" secret /></div>
            </AlertDescription>
          </Alert>
        )}

        {configured ? (
          <div className="space-y-3 text-sm">
            <div className="space-y-1.5">
              <Label>Webhook-URL (POST)</Label>
              <CopyField value={p.webhookUrl} label="Webhook-URL" />
            </div>
            <div className="space-y-1.5">
              <Label>Konfigurations-URL (GET, Bearer-Secret)</Label>
              <CopyField value={p.configUrl} label="Konfigurations-URL" />
            </div>
            <p className="text-muted-foreground">
              Adapter: {p.providers.find((x) => x.id === p.provider)?.label ?? p.provider} · Secret endet auf …{p.secretHint}
              {p.lastEventAt && ` · letztes Ereignis ${new Date(p.lastEventAt).toLocaleString("de-DE")}`}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="tel-provider">Adapter</Label>
            <Select value={provider} onValueChange={setProvider} disabled={!p.canManage}>
              <SelectTrigger id="tel-provider"><SelectValue /></SelectTrigger>
              <SelectContent>
                {p.providers.map((x) => (
                  <SelectItem key={x.id} value={x.id}>{x.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">{p.providers.find((x) => x.id === provider)?.description}</p>
          </div>
        )}

        {p.canManage && (
          <div className="flex flex-wrap gap-2">
            {!configured ? (
              <Button disabled={pending || !p.infrastructureReady} onClick={() => run(() => configureTelephonyAction({ provider }), setReveal)}>
                {pending && <Loader2 className="animate-spin" />} Einrichten
              </Button>
            ) : (
              <>
                <Button variant="outline" disabled={pending}
                  onClick={() => { if (window.confirm("Neues Secret erzeugen? Das alte wird sofort ungültig.")) run(rotateTelephonySecretAction, setReveal); }}>
                  <KeyRound /> Secret erneuern
                </Button>
                <Button variant="outline" className="text-destructive" disabled={pending}
                  onClick={() => { if (window.confirm("Telefonie-Integration trennen?")) run(disconnectTelephonyAction); }}>
                  <Unplug /> Trennen
                </Button>
              </>
            )}
          </div>
        )}

        {p.canManage && p.provider === "demo" && configured && (
          <div className="space-y-2 rounded-lg border border-dashed p-3">
            <p className="text-sm font-medium">Testanruf simulieren (Demo)</p>
            <p className="text-xs text-muted-foreground">
              Sendet ein signiertes Ereignis über HTTP an den Webhook und durchläuft die komplette Verarbeitung.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => sendDemoCallAction({ scenario: "normal" }))}>
                <PhoneIncoming /> Normale Anfrage
              </Button>
              <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => sendDemoCallAction({ scenario: "emergency" }))}>
                <Siren /> Notfall
              </Button>
              <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => sendDemoCallAction({ scenario: "missed" }))}>
                <PhoneMissed /> Verpasster Anruf
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
