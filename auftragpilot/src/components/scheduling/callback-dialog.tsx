"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, SelectField, type Option } from "@/components/forms/field";
import { handleActionResult } from "@/components/forms/server-errors";
import { URGENCIES, URGENCY } from "@/config/labels";
import { saveCallbackAction } from "@/server/actions/scheduling";
import { callbackSchema, type CallbackInput } from "@/validation/scheduling";
import { useUrlDialog } from "./use-url-dialog";

export function CallbackDialog({
  callbackId,
  defaults,
  leads,
  members,
}: {
  callbackId: string | null;
  defaults: CallbackInput;
  leads: Option[];
  members: Option[];
}) {
  const { close } = useUrlDialog(["rueckruf", "neu", "lead", "anruf"]);
  const router = useRouter();
  const [open, setOpen] = useState(true);
  const form = useForm<CallbackInput>({ resolver: zodResolver(callbackSchema), defaultValues: defaults });
  const { errors, isSubmitting } = form.formState;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { setOpen(false); close(); } }}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{callbackId ? "Rückruf bearbeiten" : "Rückruf planen"}</DialogTitle>
          <DialogDescription>Fälligkeit in der Zeitzone des Betriebs. Erinnerungen erscheinen als Benachrichtigung.</DialogDescription>
        </DialogHeader>
        <form method="post"
          id="callback-form"
          noValidate
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={form.handleSubmit(async (values) => {
            if (handleActionResult(await saveCallbackAction(callbackId, values), form.setError)) {
              setOpen(false);
              close();
              router.refresh();
            }
          })}
        >
          <Field label="Aufgabe" htmlFor="c-title" error={errors.title?.message} required className="sm:col-span-2">
            <Input placeholder="z. B. Termin für Reparatur abstimmen" {...form.register("title")} />
          </Field>
          <Field label="Kontakt" htmlFor="c-contact" error={errors.contactName?.message}>
            <Input {...form.register("contactName")} />
          </Field>
          <Field label="Telefon" htmlFor="c-phone" error={errors.phone?.message}>
            <Input type="tel" {...form.register("phone")} />
          </Field>
          <Field label="Fällig am" htmlFor="c-due" error={errors.dueAt?.message} required>
            <Input type="datetime-local" {...form.register("dueAt")} />
          </Field>
          <SelectField control={form.control} name="priority" label="Priorität"
            options={URGENCIES.map((u) => ({ value: u, label: URGENCY[u].label }))} />
          <SelectField control={form.control} name="leadId" label="Lead" options={[{ value: "", label: "Kein Lead" }, ...leads]} />
          <SelectField control={form.control} name="assignedTo" label="Verantwortlich"
            options={[{ value: "", label: "Alle Mitarbeiter" }, ...members]} />
          <Field label="Notizen" htmlFor="c-notes" error={errors.notes?.message} className="sm:col-span-2">
            <Textarea rows={3} {...form.register("notes")} />
          </Field>
        </form>
        <DialogFooter>
          <Button type="submit" form="callback-form" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" />} Speichern
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
