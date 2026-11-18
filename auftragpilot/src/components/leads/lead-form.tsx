"use client";

import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, SelectField, type Option } from "@/components/forms/field";
import { handleActionResult } from "@/components/forms/server-errors";
import {
  LEAD_SOURCE,
  LEAD_SOURCES,
  LEAD_STATUS,
  LEAD_STATUSES,
  TRADE,
  TRADES,
  URGENCIES,
  URGENCY,
} from "@/config/labels";
import { createLeadAction, updateLeadAction } from "@/server/actions/leads";
import { leadSchema, type LeadInput } from "@/validation/leads";

export const EMPTY_LEAD: LeadInput = {
  name: "",
  phone: "",
  email: "",
  street: "",
  postalCode: "",
  city: "",
  trade: "sonstiges",
  problemDescription: "",
  urgency: "normal",
  source: "manual",
  status: "new",
  assignedTo: "",
};

export function LeadForm({
  leadId,
  defaults = EMPTY_LEAD,
  members,
}: {
  leadId?: string;
  defaults?: LeadInput;
  members: Option[];
}) {
  const form = useForm<LeadInput>({ resolver: zodResolver(leadSchema), defaultValues: defaults });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: LeadInput) {
    const result = leadId ? await updateLeadAction(leadId, values) : await createLeadAction(values);
    handleActionResult(result, form.setError);
  }

  return (
    <form method="post" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Kontakt</CardTitle>
          <CardDescription>Nur Daten erfassen, die für die Bearbeitung der Anfrage notwendig sind.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="name" error={errors.name?.message} required className="sm:col-span-2">
            <Input autoComplete="off" {...form.register("name")} />
          </Field>
          <Field label="Telefon" htmlFor="phone" error={errors.phone?.message}>
            <Input type="tel" {...form.register("phone")} />
          </Field>
          <Field label="E-Mail" htmlFor="email" error={errors.email?.message}>
            <Input type="email" {...form.register("email")} />
          </Field>
          <Field label="Straße und Hausnummer" htmlFor="street" error={errors.street?.message} className="sm:col-span-2">
            <Input {...form.register("street")} />
          </Field>
          <Field label="PLZ" htmlFor="postalCode" error={errors.postalCode?.message}>
            <Input inputMode="numeric" {...form.register("postalCode")} />
          </Field>
          <Field label="Ort" htmlFor="city" error={errors.city?.message}>
            <Input {...form.register("city")} />
          </Field>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Anfrage</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <SelectField control={form.control} name="trade" label="Gewerk" error={errors.trade?.message}
            options={TRADES.map((t) => ({ value: t, label: TRADE[t] }))} />
          <SelectField control={form.control} name="urgency" label="Dringlichkeit" error={errors.urgency?.message}
            options={URGENCIES.map((u) => ({ value: u, label: URGENCY[u].label }))} />
          <Field label="Beschreibung des Problems" htmlFor="problemDescription" error={errors.problemDescription?.message}
            className="sm:col-span-2">
            <Textarea rows={4} {...form.register("problemDescription")} />
          </Field>
          <SelectField control={form.control} name="source" label="Quelle" error={errors.source?.message}
            options={LEAD_SOURCES.map((s) => ({ value: s, label: LEAD_SOURCE[s] }))} />
          <SelectField control={form.control} name="status" label="Status" error={errors.status?.message}
            options={LEAD_STATUSES.map((s) => ({ value: s, label: LEAD_STATUS[s].label }))} />
          <SelectField control={form.control} name="assignedTo" label="Verantwortlich" error={errors.assignedTo?.message}
            className="sm:col-span-2" options={[{ value: "", label: "Niemand zugewiesen" }, ...members]} />
        </CardContent>
      </Card>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />}
          {leadId ? "Änderungen speichern" : "Lead anlegen"}
        </Button>
        <Button variant="outline" asChild>
          <Link href={leadId ? `/leads/${leadId}` : "/leads"}>Abbrechen</Link>
        </Button>
      </div>
    </form>
  );
}
