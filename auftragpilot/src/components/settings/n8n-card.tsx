"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, Loader2, Send, Unplug } from "lucide-react";
import { toast } from "sonner";
import { CopyField } from "@/components/shared/copy-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/forms/field";
import { handleActionResult } from "@/components/forms/server-errors";
import { configureN8nAction, disconnectN8nAction, testN8nAction } from "@/server/actions/integrations";
import { n8nSchema, type N8nInput } from "@/validation/assistant";

const EVENTS: { id: N8nInput["events"][number]; label: string }[] = [
  { id: "lead.created", label: "Lead angelegt" },
  { id: "lead.status_changed", label: "Lead-Status geändert" },
  { id: "call.received", label: "Anruf eingegangen (Telefonie)" },
  { id: "callback.created", label: "Rückruf geplant" },
  { id: "appointment.confirmed", label: "Termin bestätigt" },
];

export function N8nCard({ status, defaults, ready }: { status: string; defaults: N8nInput; ready: boolean }) {
  const router = useRouter();
  const [secret, setSecret] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const form = useForm<N8nInput>({ resolver: zodResolver(n8nSchema), defaultValues: defaults });
  const { errors, isSubmitting } = form.formState;
  const configured = status !== "not_connected";

  return (
    <div className="space-y-4">
      {secret && (
        <Alert variant="success">
          <KeyRound />
          <AlertTitle>Signatur-Secret – nur jetzt sichtbar</AlertTitle>
          <AlertDescription className="w-full">
            <p>Prüfen Sie in n8n den Header <code>x-auftragpilot-signature</code> (HMAC-SHA256 über „Zeitstempel.Body“).</p>
            <div className="w-full"><CopyField value={secret} label="Secret" /></div>
          </AlertDescription>
        </Alert>
      )}
      <form method="post" noValidate className="space-y-4"
        onSubmit={form.handleSubmit(async (v) => {
          const r = await configureN8nAction(v);
          if (handleActionResult(r, form.setError, "n8n konfiguriert – bitte Testereignis senden.") && r.data) {
            setSecret(r.data.secret);
            router.refresh();
          }
        })}>
        <Field label="n8n-Webhook-URL" htmlFor="n8n-url" error={errors.webhookUrl?.message} hint="Production-URL des Webhook-Knotens in n8n (HTTPS).">
          <Input placeholder="https://n8n.example.de/webhook/…" {...form.register("webhookUrl")} />
        </Field>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Ereignisse</legend>
          <Controller control={form.control} name="events"
            render={({ field }) => (
              <div className="grid gap-2 sm:grid-cols-2">
                {EVENTS.map((e) => (
                  <label key={e.id} className="flex items-center gap-2 text-sm">
                    <Checkbox checked={field.value.includes(e.id)}
                      onCheckedChange={(c) => field.onChange(c ? [...field.value, e.id] : field.value.filter((x) => x !== e.id))} />
                    {e.label}
                  </label>
                ))}
              </div>
            )} />
          {errors.events && <p className="text-xs text-destructive">{errors.events.message}</p>}
        </fieldset>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={isSubmitting || !ready}>
            {isSubmitting && <Loader2 className="animate-spin" />} {configured ? "Speichern & neues Secret" : "Verbinden"}
          </Button>
          {configured && (
            <>
              <Button type="button" variant="outline" disabled={pending}
                onClick={() => startTransition(async () => { const r = await testN8nAction(); if (r.ok) toast.success(r.message); else toast.error(r.error); router.refresh(); })}>
                {pending ? <Loader2 className="animate-spin" /> : <Send />} Testereignis senden
              </Button>
              <Button type="button" variant="ghost" className="text-destructive" disabled={pending}
                onClick={() => startTransition(async () => { const r = await disconnectN8nAction(); if (r.ok) toast.success(r.message); else toast.error(r.error); router.refresh(); })}>
                <Unplug /> Trennen
              </Button>
            </>
          )}
        </div>
      </form>
    </div>
  );
}
