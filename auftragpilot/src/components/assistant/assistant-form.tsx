"use client";

import { Controller, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Field, SelectField } from "@/components/forms/field";
import { handleActionResult } from "@/components/forms/server-errors";
import { saveAssistantSettingsAction } from "@/server/actions/integrations";
import { assistantSchema, type AssistantInput } from "@/validation/assistant";

export function AssistantForm({
  defaults,
  canManage,
  telephonyStatus,
  telephonyProvider,
}: {
  defaults: AssistantInput;
  canManage: boolean;
  telephonyStatus: string;
  telephonyProvider: string;
}) {
  const form = useForm<AssistantInput>({ resolver: zodResolver(assistantSchema), defaultValues: defaults });
  const faqs = useFieldArray({ control: form.control, name: "faqs" });
  const { errors, isSubmitting } = form.formState;

  const modeOptions = [
    { value: "off", label: "Aus" },
    ...(telephonyProvider === "demo" ? [{ value: "demo", label: "Demo (simulierte Anrufe)" }] : []),
    ...(telephonyStatus === "connected" ? [{ value: "live", label: "Live (verbundener Anbieter)" }] : []),
  ];

  return (
    <form
      method="post"
      noValidate
      onSubmit={form.handleSubmit(async (v) => handleActionResult(await saveAssistantSettingsAction(v), form.setError))}
      className="space-y-6"
    >
      <fieldset disabled={!canManage} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Begrüßung und Transparenz</CardTitle>
            <CardDescription>Anrufende müssen erkennen können, dass sie mit einem KI-System sprechen.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="Betriebsname" htmlFor="businessName" error={errors.businessName?.message} required>
              <Input {...form.register("businessName")} />
            </Field>
            <SelectField control={form.control} name="language" label="Sprache"
              options={[{ value: "de-DE", label: "Deutsch" }, { value: "en-US", label: "Englisch" }, { value: "tr-TR", label: "Türkisch" }]} />
            <Field label="Begrüßung" htmlFor="greeting" error={errors.greeting?.message} required className="sm:col-span-2">
              <Textarea rows={2} {...form.register("greeting")} />
            </Field>
            <Field label="KI-Hinweis (wird zu Beginn jedes Gesprächs gesagt)" htmlFor="aiDisclosure" error={errors.aiDisclosure?.message}
              required className="sm:col-span-2">
              <Textarea rows={3} {...form.register("aiDisclosure")} />
            </Field>
            <Field label="Verhalten / Gesprächsleitfaden" htmlFor="behavior" error={errors.behavior?.message} className="sm:col-span-2"
              hint="z. B. „Erfrage Name, Rückrufnummer, Adresse und Anliegen. Mache keine Preis- oder Terminzusagen.“">
              <Textarea rows={4} {...form.register("behavior")} />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notfälle und Eskalation</CardTitle>
            <CardDescription>Notfälle werden immer zur menschlichen Prüfung markiert – der Assistent sagt nichts verbindlich zu.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field label="Notfall-Stichworte (kommagetrennt)" htmlFor="emergencyKeywords" error={errors.emergencyKeywords?.message}
              className="sm:col-span-2">
              <Input {...form.register("emergencyKeywords")} />
            </Field>
            <Field label="Notfallregeln" htmlFor="emergencyRules" error={errors.emergencyRules?.message} className="sm:col-span-2"
              hint="z. B. „Bei Gasgeruch: Gebäude verlassen, Gasversorger-Notruf wählen, keine Schalter betätigen.“">
              <Textarea rows={3} {...form.register("emergencyRules")} />
            </Field>
            <Field label="Eskalationsnummer (Bereitschaft)" htmlFor="escalationPhone" error={errors.escalationPhone?.message}>
              <Input type="tel" {...form.register("escalationPhone")} />
            </Field>
            <div className="flex items-center justify-between gap-3 rounded-md border p-3 sm:mt-6">
              <label htmlFor="notifyOnEmergency" className="text-sm">Bei Notfällen sofort benachrichtigen</label>
              <Controller control={form.control} name="notifyOnEmergency"
                render={({ field }) => <Switch id="notifyOnEmergency" checked={field.value} onCheckedChange={field.onChange} />} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Häufige Fragen</CardTitle>
            <CardDescription>Antworten, die der Assistent geben darf (z. B. Einsatzgebiet, Notdienstpauschale nur wenn freigegeben).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {faqs.fields.length === 0 && <p className="text-sm text-muted-foreground">Noch keine Einträge.</p>}
            {faqs.fields.map((f, i) => (
              <div key={f.id} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_auto]">
                <Field label="Frage" htmlFor={`faq-q-${i}`} error={errors.faqs?.[i]?.question?.message}>
                  <Input {...form.register(`faqs.${i}.question`)} />
                </Field>
                <Field label="Antwort" htmlFor={`faq-a-${i}`} error={errors.faqs?.[i]?.answer?.message}>
                  <Textarea rows={2} {...form.register(`faqs.${i}.answer`)} />
                </Field>
                <Button type="button" variant="ghost" size="icon" className="sm:mt-6" aria-label={`Frage ${i + 1} entfernen`}
                  onClick={() => faqs.remove(i)}>
                  <Trash2 />
                </Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => faqs.append({ question: "", answer: "" })}
              disabled={faqs.fields.length >= 30}>
              <Plus /> Frage hinzufügen
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Betrieb und Datenschutz</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <SelectField control={form.control} name="mode" label="Betriebsmodus" error={errors.mode?.message} options={modeOptions}
              hint="„Live“ ist erst wählbar, wenn ein Telefonieanbieter verbunden und getestet ist." />
            <div className="flex items-start justify-between gap-3 rounded-md border p-3 sm:mt-6">
              <label htmlFor="recordTranscripts" className="text-sm leading-snug">
                Transkripte speichern
                <span className="block text-xs text-muted-foreground">Nur mit dokumentierter Einwilligung; automatische Löschung nach Frist.</span>
              </label>
              <Controller control={form.control} name="recordTranscripts"
                render={({ field }) => <Switch id="recordTranscripts" checked={field.value} onCheckedChange={field.onChange} />} />
            </div>
          </CardContent>
        </Card>
      </fieldset>
      {canManage ? (
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />} Einstellungen speichern
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">Nur Inhaber können diese Einstellungen ändern.</p>
      )}
    </form>
  );
}
