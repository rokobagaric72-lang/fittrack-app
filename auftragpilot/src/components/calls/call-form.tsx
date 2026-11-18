"use client";

import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, ShieldAlert } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, SelectField, type Option } from "@/components/forms/field";
import { handleActionResult } from "@/components/forms/server-errors";
import { CALL_OUTCOME, CALL_OUTCOMES, CALL_STATUS, CALL_STATUSES } from "@/config/labels";
import { createCallAction, updateCallAction } from "@/server/actions/calls";
import { callSchema, type CallInput } from "@/validation/calls";

export function CallForm({
  callId,
  defaults,
  leads,
  transcriptsEnabled,
}: {
  callId?: string;
  defaults: CallInput;
  leads: Option[];
  transcriptsEnabled: boolean;
}) {
  const form = useForm<CallInput>({ resolver: zodResolver(callSchema), defaultValues: defaults });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: CallInput) {
    const r = callId ? await updateCallAction(callId, values) : await createCallAction(values);
    handleActionResult(r, form.setError);
  }

  return (
    <form method="post" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Anrufdaten</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Anrufer" htmlFor="callerName" error={errors.callerName?.message}>
            <Input {...form.register("callerName")} />
          </Field>
          <Field label="Telefonnummer" htmlFor="callerPhone" error={errors.callerPhone?.message}>
            <Input type="tel" {...form.register("callerPhone")} />
          </Field>
          <Field label="Datum und Uhrzeit" htmlFor="startedAt" error={errors.startedAt?.message} required>
            <Input type="datetime-local" {...form.register("startedAt")} />
          </Field>
          <Field label="Dauer (Minuten)" htmlFor="durationMinutes" error={errors.durationMinutes?.message}>
            <Input inputMode="numeric" {...form.register("durationMinutes")} />
          </Field>
          <SelectField control={form.control} name="direction" label="Richtung"
            options={[{ value: "inbound", label: "Eingehend" }, { value: "outbound", label: "Ausgehend" }]} />
          <SelectField control={form.control} name="outcome" label="Ergebnis" error={errors.outcome?.message}
            options={CALL_OUTCOMES.map((o) => ({ value: o, label: CALL_OUTCOME[o].label }))} />
          <SelectField control={form.control} name="status" label="Status" error={errors.status?.message}
            options={CALL_STATUSES.map((s) => ({ value: s, label: CALL_STATUS[s].label }))} />
          <SelectField control={form.control} name="leadId" label="Verknüpfter Lead" error={errors.leadId?.message}
            options={[{ value: "", label: "Kein Lead" }, ...leads]} />
          <Field label="Gesprächszusammenfassung" htmlFor="summary" error={errors.summary?.message} className="sm:col-span-2"
            hint="Kurz und sachlich: Anliegen, Adresse, Dringlichkeit, vereinbarte nächste Schritte.">
            <Textarea rows={5} {...form.register("summary")} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Transkript (optional)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {!transcriptsEnabled ? (
            <Alert variant="info">
              <ShieldAlert />
              <AlertDescription>
                Transkripte sind für diesen Betrieb deaktiviert (Datenminimierung). Ein Inhaber kann sie unter
                „KI-Telefonassistent“ aktivieren, wenn eine rechtmäßige Erfassung sichergestellt ist.
              </AlertDescription>
            </Alert>
          ) : (
            <>
              <Field label="Transkript" htmlFor="transcript" error={errors.transcript?.message}>
                <Textarea rows={6} {...form.register("transcript")} />
              </Field>
              <div className="flex items-start gap-2.5">
                <Controller
                  control={form.control}
                  name="transcriptConsent"
                  render={({ field }) => (
                    <Checkbox id="transcriptConsent" className="mt-0.5" checked={field.value}
                      onCheckedChange={(v) => field.onChange(v === true)} />
                  )}
                />
                <label htmlFor="transcriptConsent" className="text-sm leading-snug">
                  Die anrufende Person wurde informiert und die Erfassung ist rechtmäßig (z. B. Einwilligung dokumentiert).
                </label>
              </div>
              {errors.transcriptConsent && <p className="text-xs text-destructive">{errors.transcriptConsent.message}</p>}
            </>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />}
          {callId ? "Änderungen speichern" : "Anruf speichern"}
        </Button>
        <Button variant="outline" asChild>
          <Link href={callId ? `/anrufe/${callId}` : "/anrufe"}>Abbrechen</Link>
        </Button>
      </div>
    </form>
  );
}
