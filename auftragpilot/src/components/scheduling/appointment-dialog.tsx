"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarCheck2, CheckCircle2, Loader2, RotateCcw, Trash2, XCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, SelectField, type Option } from "@/components/forms/field";
import { handleActionResult } from "@/components/forms/server-errors";
import { StatusBadge } from "@/components/shared/status-badge";
import { APPOINTMENT_STATUS, APPOINTMENT_STATUSES } from "@/config/labels";
import type { ActionResult } from "@/lib/action-result";
import {
  changeAppointmentStatusAction,
  deleteAppointmentAction,
  saveAppointmentAction,
} from "@/server/actions/scheduling";
import { appointmentSchema, type AppointmentInput } from "@/validation/scheduling";
import { useUrlDialog } from "./use-url-dialog";

export type AppointmentDialogProps = {
  appointmentId: string | null;
  defaults: AppointmentInput;
  currentStatus?: string;
  reminderInfo?: string | null;
  leads: Option[];
  members: Option[];
};

export function AppointmentDialog({ appointmentId, defaults, currentStatus, reminderInfo, leads, members }: AppointmentDialogProps) {
  const { close } = useUrlDialog(["termin", "neu", "lead", "start"]);
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(true);
  const form = useForm<AppointmentInput>({ resolver: zodResolver(appointmentSchema), defaultValues: defaults });
  const { errors, isSubmitting } = form.formState;
  const status = useWatch({ control: form.control, name: "status" });
  const customerConfirmed = useWatch({ control: form.control, name: "customerConfirmed" });

  function finish() {
    setOpen(false);
    close();
    router.refresh();
  }

  function runStatus(action: () => Promise<ActionResult>) {
    startTransition(async () => {
      const r = await action();
      if (handleActionResult(r)) finish();
    });
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { setOpen(false); close(); } }}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {appointmentId ? "Termin bearbeiten" : "Termin vorschlagen"}
            {currentStatus && <StatusBadge map={APPOINTMENT_STATUS} value={currentStatus} />}
          </DialogTitle>
          <DialogDescription>
            Zeiten in der Zeitzone des Betriebs. Als „bestätigt“ gilt ein Termin erst nach ausdrücklicher Zusage des Kunden.
          </DialogDescription>
        </DialogHeader>
        <form method="post"
          id="appointment-form"
          noValidate
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={form.handleSubmit(async (values) => {
            const r = await saveAppointmentAction(appointmentId, values);
            if (handleActionResult(r, form.setError)) finish();
          })}
        >
          <Field label="Titel" htmlFor="a-title" error={errors.title?.message} required className="sm:col-span-2">
            <Input placeholder="z. B. Heizungswartung vor Ort" {...form.register("title")} />
          </Field>
          <Field label="Beginn" htmlFor="a-start" error={errors.startsAt?.message} required>
            <Input type="datetime-local" {...form.register("startsAt")} />
          </Field>
          <Field label="Ende" htmlFor="a-end" error={errors.endsAt?.message} required>
            <Input type="datetime-local" {...form.register("endsAt")} />
          </Field>
          <Field label="Ort" htmlFor="a-location" error={errors.location?.message} className="sm:col-span-2">
            <Input {...form.register("location")} />
          </Field>
          <SelectField control={form.control} name="leadId" label="Lead" options={[{ value: "", label: "Kein Lead" }, ...leads]} />
          <SelectField control={form.control} name="assignedTo" label="Verantwortlich"
            options={[{ value: "", label: "Niemand zugewiesen" }, ...members]} />
          <SelectField control={form.control} name="status" label="Status" error={errors.status?.message}
            options={APPOINTMENT_STATUSES.map((s) => ({ value: s, label: APPOINTMENT_STATUS[s].label }))} />
          <SelectField control={form.control} name="reminderMinutes" label="Erinnerung" hint={reminderInfo ?? undefined}
            options={[
              { value: "", label: "Keine Erinnerung" },
              { value: "30", label: "30 Minuten vorher" },
              { value: "60", label: "1 Stunde vorher" },
              { value: "120", label: "2 Stunden vorher" },
              { value: "1440", label: "1 Tag vorher" },
            ]} />
          <Field label="Beschreibung" htmlFor="a-desc" error={errors.description?.message} className="sm:col-span-2">
            <Textarea rows={3} {...form.register("description")} />
          </Field>
          <div className="space-y-1 sm:col-span-2">
            <div className="flex items-start gap-2.5 rounded-md border p-3">
              <Controller
                control={form.control}
                name="customerConfirmed"
                render={({ field }) => (
                  <Checkbox id="a-confirmed" className="mt-0.5" checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
                )}
              />
              <label htmlFor="a-confirmed" className="text-sm leading-snug">
                Der Kunde hat diesen Termin <strong>ausdrücklich bestätigt</strong> (z. B. telefonisch oder schriftlich).
              </label>
            </div>
            {errors.customerConfirmed && <p className="text-xs font-medium text-destructive">{errors.customerConfirmed.message}</p>}
            {(status === "confirmed" || status === "completed") && !customerConfirmed && (
              <Alert variant="warning" className="mt-2">
                <AlertDescription>Ohne Kundenbestätigung kann der Termin nicht als gebucht gespeichert werden.</AlertDescription>
              </Alert>
            )}
          </div>
        </form>
        <DialogFooter className="gap-2 sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {appointmentId && currentStatus === "proposed" && (
              <Button variant="outline" size="sm" disabled={pending}
                onClick={() => runStatus(() => changeAppointmentStatusAction({ id: appointmentId, action: "confirm" }))}>
                <CalendarCheck2 /> Kunde hat bestätigt
              </Button>
            )}
            {appointmentId && currentStatus === "confirmed" && (
              <Button variant="outline" size="sm" disabled={pending}
                onClick={() => runStatus(() => changeAppointmentStatusAction({ id: appointmentId, action: "complete" }))}>
                <CheckCircle2 /> Abschließen
              </Button>
            )}
            {appointmentId && (currentStatus === "proposed" || currentStatus === "confirmed") && (
              <Button variant="outline" size="sm" disabled={pending}
                onClick={() => runStatus(() => changeAppointmentStatusAction({ id: appointmentId, action: "cancel" }))}>
                <XCircle /> Absagen
              </Button>
            )}
            {appointmentId && (currentStatus === "cancelled" || currentStatus === "completed") && (
              <Button variant="outline" size="sm" disabled={pending}
                onClick={() => runStatus(() => changeAppointmentStatusAction({ id: appointmentId, action: "reopen" }))}>
                <RotateCcw /> Wieder öffnen
              </Button>
            )}
            {appointmentId && (
              <Button variant="ghost" size="sm" className="text-destructive" disabled={pending}
                onClick={() => {
                  if (window.confirm("Termin endgültig löschen?")) runStatus(() => deleteAppointmentAction(appointmentId));
                }}>
                <Trash2 /> Löschen
              </Button>
            )}
          </div>
          <Button type="submit" form="appointment-form" disabled={isSubmitting || pending}>
            {(isSubmitting || pending) && <Loader2 className="animate-spin" />}
            Speichern
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function NewAppointmentButton({ label = "Termin vorschlagen" }: { label?: string }) {
  const router = useRouter();
  return (
    <Button onClick={() => {
      const params = new URLSearchParams(window.location.search);
      params.set("neu", "1");
      router.replace(`?${params.toString()}`, { scroll: false });
    }}>
      {label}
    </Button>
  );
}

