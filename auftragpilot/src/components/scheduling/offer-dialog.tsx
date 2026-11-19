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
import { OFFER_STATUS, OFFER_STATUSES } from "@/config/labels";
import { saveOfferAction } from "@/server/actions/offers";
import { offerSchema, type OfferInput } from "@/validation/offers";
import { useUrlDialog } from "./use-url-dialog";

export function OfferDialog({ offerId, defaults, leads }: { offerId: string | null; defaults: OfferInput; leads: Option[] }) {
  const { close } = useUrlDialog(["angebot", "neu", "lead"]);
  const router = useRouter();
  const [open, setOpen] = useState(true);
  const form = useForm<OfferInput>({ resolver: zodResolver(offerSchema), defaultValues: defaults });
  const { errors, isSubmitting } = form.formState;
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { setOpen(false); close(); } }}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{offerId ? "Angebot bearbeiten" : "Angebot erfassen"}</DialogTitle>
          <DialogDescription>Erfassen Sie Angebote aus Ihrer Branchensoftware, um sie nachzuverfolgen.</DialogDescription>
        </DialogHeader>
        <form id="offer-form" method="post" noValidate className="grid gap-4 sm:grid-cols-2"
          onSubmit={form.handleSubmit(async (v) => {
            if (handleActionResult(await saveOfferAction(offerId, v), form.setError)) { setOpen(false); close(); router.refresh(); }
          })}>
          <Field label="Kunde" htmlFor="o-customer" error={errors.customerName?.message} required>
            <Input {...form.register("customerName")} />
          </Field>
          <SelectField control={form.control} name="leadId" label="Lead" options={[{ value: "", label: "Kein Lead" }, ...leads]} />
          <Field label="Bezeichnung" htmlFor="o-title" error={errors.title?.message} required className="sm:col-span-2">
            <Input placeholder="z. B. Austausch Gastherme" {...form.register("title")} />
          </Field>
          <Field label="Betrag (netto, €)" htmlFor="o-amount" error={errors.amount?.message} required>
            <Input inputMode="decimal" placeholder="1.250,00" {...form.register("amount")} />
          </Field>
          <Field label="Angebotsdatum" htmlFor="o-date" error={errors.offerDate?.message} required>
            <Input type="date" {...form.register("offerDate")} />
          </Field>
          <Field label="Nachfassen am" htmlFor="o-follow" error={errors.followUpDate?.message}
            hint="Am Fälligkeitstag erscheint eine Erinnerung.">
            <Input type="date" {...form.register("followUpDate")} />
          </Field>
          <SelectField control={form.control} name="status" label="Status"
            options={OFFER_STATUSES.map((s) => ({ value: s, label: OFFER_STATUS[s].label }))} />
          <Field label="Notizen" htmlFor="o-notes" error={errors.notes?.message} className="sm:col-span-2">
            <Textarea rows={3} {...form.register("notes")} />
          </Field>
        </form>
        <DialogFooter>
          <Button type="submit" form="offer-form" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" />} Speichern
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
