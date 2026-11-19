"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MailCheck, UserPlus } from "lucide-react";
import { CopyField } from "@/components/shared/copy-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Field, SelectField } from "@/components/forms/field";
import { handleActionResult } from "@/components/forms/server-errors";
import { TIMEZONES, WORKSPACE_TRADE, WORKSPACE_TRADES } from "@/config/labels";
import {
  changePasswordAction,
  inviteMemberAction,
  saveNotificationPrefsAction,
  updateAccountAction,
  updateOpeningHoursAction,
  updateRetentionAction,
  updateWorkspaceProfileAction,
  type InviteResult,
} from "@/server/actions/settings";
import {
  accountSchema,
  changePasswordSchema,
  inviteSchema,
  notificationPrefsSchema,
  openingHoursSchema,
  retentionSchema,
  WEEKDAYS,
  WEEKDAY_LABEL,
  workspaceProfileSchema,
  type AccountInput,
  type ChangePasswordInput,
  type InviteInput,
  type NotificationPrefsInput,
  type OpeningHoursInput,
  type RetentionInput,
  type WorkspaceProfileInput,
} from "@/validation/settings";

function Submit({ pending, label = "Speichern" }: { pending: boolean; label?: string }) {
  return (
    <Button type="submit" disabled={pending}>
      {pending && <Loader2 className="animate-spin" />} {label}
    </Button>
  );
}

export function WorkspaceProfileForm({ defaults, canEdit }: { defaults: WorkspaceProfileInput; canEdit: boolean }) {
  const form = useForm<WorkspaceProfileInput>({ resolver: zodResolver(workspaceProfileSchema), defaultValues: defaults });
  const { errors, isSubmitting } = form.formState;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Unternehmensprofil</CardTitle>
        <CardDescription>Stammdaten Ihres Betriebs.</CardDescription>
      </CardHeader>
      <CardContent>
        <form method="post" noValidate onSubmit={form.handleSubmit(async (v) => handleActionResult(await updateWorkspaceProfileAction(v), form.setError))}>
          <fieldset disabled={!canEdit} className="grid gap-4 sm:grid-cols-2">
            <Field label="Betriebsname" htmlFor="ws-name" error={errors.name?.message} required className="sm:col-span-2">
              <Input {...form.register("name")} />
            </Field>
            <Field label="Ansprechpartner" htmlFor="ws-contact" error={errors.contactName?.message}><Input {...form.register("contactName")} /></Field>
            <Field label="Telefon" htmlFor="ws-phone" error={errors.phone?.message}><Input type="tel" {...form.register("phone")} /></Field>
            <Field label="E-Mail" htmlFor="ws-email" error={errors.email?.message}><Input type="email" {...form.register("email")} /></Field>
            <SelectField control={form.control} name="trade" label="Branche" options={WORKSPACE_TRADES.map((t) => ({ value: t, label: WORKSPACE_TRADE[t] }))} />
            <Field label="Straße" htmlFor="ws-street" error={errors.street?.message} className="sm:col-span-2"><Input {...form.register("street")} /></Field>
            <Field label="PLZ" htmlFor="ws-plz" error={errors.postalCode?.message}><Input inputMode="numeric" {...form.register("postalCode")} /></Field>
            <Field label="Ort" htmlFor="ws-city" error={errors.city?.message}><Input {...form.register("city")} /></Field>
            <SelectField control={form.control} name="timezone" label="Zeitzone" options={TIMEZONES.map((t) => ({ value: t, label: t }))}
              hint="Alle Zeiten, Tagesgrenzen und Erinnerungen richten sich nach dieser Zeitzone." />
            {canEdit && <div className="sm:col-span-2"><Submit pending={isSubmitting} /></div>}
          </fieldset>
          {!canEdit && <p className="mt-4 text-sm text-muted-foreground">Nur Inhaber können das Profil ändern.</p>}
        </form>
      </CardContent>
    </Card>
  );
}

export function OpeningHoursForm({ defaults, canEdit }: { defaults: OpeningHoursInput; canEdit: boolean }) {
  const form = useForm<OpeningHoursInput>({ resolver: zodResolver(openingHoursSchema), defaultValues: defaults });
  const { errors, isSubmitting } = form.formState;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Öffnungszeiten</CardTitle>
        <CardDescription>Werden u. a. vom Telefonassistenten genutzt (Konfigurationsschnittstelle).</CardDescription>
      </CardHeader>
      <CardContent>
        <form method="post" noValidate onSubmit={form.handleSubmit(async (v) => handleActionResult(await updateOpeningHoursAction(v), form.setError))}>
          <fieldset disabled={!canEdit} className="space-y-3">
            {WEEKDAYS.map((d) => (
              <div key={d} className="grid grid-cols-[7.5rem_auto_1fr] items-center gap-3 sm:grid-cols-[9rem_auto_8rem_8rem]">
                <span className="text-sm font-medium">{WEEKDAY_LABEL[d]}</span>
                <Controller control={form.control} name={`${d}.open`}
                  render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} aria-label={`${WEEKDAY_LABEL[d]} geöffnet`} />} />
                <div className="col-span-3 flex items-center gap-2 sm:col-span-2">
                  <Input type="time" aria-label={`${WEEKDAY_LABEL[d]} von`} {...form.register(`${d}.from`)} />
                  <span className="text-muted-foreground">–</span>
                  <Input type="time" aria-label={`${WEEKDAY_LABEL[d]} bis`} {...form.register(`${d}.to`)} />
                </div>
                {errors[d]?.to && <p className="col-span-full text-xs text-destructive">{errors[d]?.to?.message}</p>}
              </div>
            ))}
            {canEdit && <Submit pending={isSubmitting} />}
          </fieldset>
        </form>
      </CardContent>
    </Card>
  );
}

export function InviteForm({ emailConfigured }: { emailConfigured: boolean }) {
  const [result, setResult] = useState<InviteResult | null>(null);
  const form = useForm<InviteInput>({ resolver: zodResolver(inviteSchema), defaultValues: { email: "", role: "member" } });
  const { errors, isSubmitting } = form.formState;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Mitarbeiter einladen</CardTitle>
        <CardDescription>
          {emailConfigured ? "Die Einladung wird per E-Mail versendet." : "E-Mail-Versand ist nicht konfiguriert – Sie erhalten einen Einladungslink zum Weitergeben."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form method="post" noValidate className="grid gap-4 sm:grid-cols-[1fr_12rem_auto] sm:items-end"
          onSubmit={form.handleSubmit(async (v) => {
            const r = await inviteMemberAction(v);
            if (handleActionResult(r, form.setError, "Einladung erstellt.") && r.data) {
              setResult(r.data);
              form.reset({ email: "", role: "member" });
            }
          })}>
          <Field label="E-Mail-Adresse" htmlFor="inv-email" error={errors.email?.message}><Input type="email" {...form.register("email")} /></Field>
          <SelectField control={form.control} name="role" label="Rolle" options={[{ value: "member", label: "Mitarbeiter" }, { value: "owner", label: "Inhaber" }]} />
          <Button type="submit" disabled={isSubmitting}>{isSubmitting ? <Loader2 className="animate-spin" /> : <UserPlus />} Einladen</Button>
        </form>
        {result && (
          <Alert variant="success">
            <MailCheck />
            <AlertDescription className="w-full">
              <p>{result.emailSent ? "E-Mail versendet. Alternativ können Sie diesen Link weitergeben (7 Tage gültig):" : "Geben Sie diesen Link an die eingeladene Person weiter (7 Tage gültig, nur einmal sichtbar):"}</p>
              <div className="w-full"><CopyField value={result.link} label="Einladungslink" /></div>
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}

export function NotificationPrefsForm({ defaults, emailConfigured }: { defaults: NotificationPrefsInput; emailConfigured: boolean }) {
  const form = useForm<NotificationPrefsInput>({ resolver: zodResolver(notificationPrefsSchema), defaultValues: defaults });
  const { errors, isSubmitting } = form.formState;
  const toggles = [
    { name: "emailUrgent" as const, label: "Dringende Anfragen und Notfälle" },
    { name: "emailNewInquiry" as const, label: "Neue Anfragen (über Telefonie/Integrationen)" },
    { name: "emailCallbacksDue" as const, label: "Fällige Rückrufe" },
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>E-Mail-Benachrichtigungen</CardTitle>
        <CardDescription>In-App-Benachrichtigungen sind immer aktiv. E-Mails werden nur mit Ihrer Zustimmung versendet und enthalten keine Kundendaten.</CardDescription>
      </CardHeader>
      <CardContent>
        {!emailConfigured && (
          <Alert variant="info" className="mb-4">
            <AlertDescription>E-Mail-Versand (Resend) ist nicht konfiguriert. Einstellungen werden gespeichert, aber erst nach Konfiguration wirksam.</AlertDescription>
          </Alert>
        )}
        <form method="post" noValidate className="space-y-4"
          onSubmit={form.handleSubmit(async (v) => handleActionResult(await saveNotificationPrefsAction(v), form.setError))}>
          {toggles.map((t) => (
            <div key={t.name} className="flex items-center justify-between gap-3 rounded-md border p-3">
              <label htmlFor={t.name} className="text-sm">{t.label}</label>
              <Controller control={form.control} name={t.name}
                render={({ field }) => <Switch id={t.name} checked={field.value} onCheckedChange={field.onChange} />} />
            </div>
          ))}
          <div className="flex items-start gap-2.5">
            <Controller control={form.control} name="consent"
              render={({ field }) => <Checkbox id="consent" className="mt-0.5" checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />} />
            <label htmlFor="consent" className="text-sm leading-snug">
              Ich willige ein, E-Mail-Benachrichtigungen an meine Konto-E-Mail-Adresse zu erhalten. Widerruf jederzeit durch Deaktivieren.
            </label>
          </div>
          {errors.consent && <p className="text-xs text-destructive">{errors.consent.message}</p>}
          <Submit pending={isSubmitting} />
        </form>
      </CardContent>
    </Card>
  );
}

export function RetentionForm({ defaults, canEdit }: { defaults: RetentionInput; canEdit: boolean }) {
  const form = useForm<RetentionInput>({ resolver: zodResolver(retentionSchema), defaultValues: defaults });
  const { errors, isSubmitting } = form.formState;
  return (
    <form method="post" noValidate onSubmit={form.handleSubmit(async (v) => handleActionResult(await updateRetentionAction(v), form.setError))}>
      <fieldset disabled={!canEdit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Transkripte löschen nach (Tagen)" htmlFor="ret-tr" error={errors.transcriptRetentionDays?.message}>
          <Input inputMode="numeric" {...form.register("transcriptRetentionDays")} />
        </Field>
        <Field label="Anrufe & abgeschlossene Leads löschen nach (Tagen)" htmlFor="ret-data" error={errors.dataRetentionDays?.message}>
          <Input inputMode="numeric" {...form.register("dataRetentionDays")} />
        </Field>
        {canEdit && <div className="sm:col-span-2"><Submit pending={isSubmitting} /></div>}
      </fieldset>
    </form>
  );
}

export function AccountForm({ defaults, email }: { defaults: AccountInput; email: string }) {
  const form = useForm<AccountInput>({ resolver: zodResolver(accountSchema), defaultValues: defaults });
  const { errors, isSubmitting } = form.formState;
  return (
    <Card>
      <CardHeader><CardTitle>Persönliche Daten</CardTitle><CardDescription>Angemeldet als {email}</CardDescription></CardHeader>
      <CardContent>
        <form method="post" noValidate className="grid gap-4 sm:grid-cols-2"
          onSubmit={form.handleSubmit(async (v) => handleActionResult(await updateAccountAction(v), form.setError))}>
          <Field label="Name" htmlFor="acc-name" error={errors.fullName?.message} required><Input {...form.register("fullName")} /></Field>
          <Field label="Telefon" htmlFor="acc-phone" error={errors.phone?.message}><Input type="tel" {...form.register("phone")} /></Field>
          <div className="sm:col-span-2"><Submit pending={isSubmitting} /></div>
        </form>
      </CardContent>
    </Card>
  );
}

export function ChangePasswordForm() {
  const form = useForm<ChangePasswordInput>({ resolver: zodResolver(changePasswordSchema), defaultValues: { current: "", password: "", confirm: "" } });
  const { errors, isSubmitting } = form.formState;
  return (
    <Card>
      <CardHeader><CardTitle>Passwort ändern</CardTitle></CardHeader>
      <CardContent>
        <form method="post" noValidate className="grid gap-4 sm:grid-cols-3"
          onSubmit={form.handleSubmit(async (v) => {
            if (handleActionResult(await changePasswordAction(v), form.setError)) form.reset();
          })}>
          <Field label="Aktuelles Passwort" htmlFor="pw-current" error={errors.current?.message}><Input type="password" autoComplete="current-password" {...form.register("current")} /></Field>
          <Field label="Neues Passwort" htmlFor="pw-new" error={errors.password?.message}><Input type="password" autoComplete="new-password" {...form.register("password")} /></Field>
          <Field label="Wiederholen" htmlFor="pw-confirm" error={errors.confirm?.message}><Input type="password" autoComplete="new-password" {...form.register("confirm")} /></Field>
          <div className="sm:col-span-3"><Submit pending={isSubmitting} label="Passwort ändern" /></div>
        </form>
      </CardContent>
    </Card>
  );
}
