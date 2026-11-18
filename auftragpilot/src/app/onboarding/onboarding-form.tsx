"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, SelectField } from "@/components/forms/field";
import { handleActionResult } from "@/components/forms/server-errors";
import { TIMEZONES, WORKSPACE_TRADE, WORKSPACE_TRADES } from "@/config/labels";
import { createWorkspaceAction } from "@/server/actions/auth";
import { onboardingSchema, type OnboardingInput } from "@/validation/auth";

export function OnboardingForm({ defaults }: { defaults: { contactName: string; email: string } }) {
  const form = useForm<OnboardingInput>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      name: "",
      contactName: defaults.contactName,
      email: defaults.email,
      phone: "",
      trade: "shk",
      timezone: "Europe/Berlin",
    },
  });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: OnboardingInput) {
    handleActionResult(await createWorkspaceAction(values), form.setError);
  }

  return (
    <form method="post" onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
      <Field label="Betriebsname" htmlFor="name" error={errors.name?.message} required className="sm:col-span-2">
        <Input autoComplete="organization" placeholder="z. B. Müller Haustechnik GmbH" {...form.register("name")} />
      </Field>
      <Field label="Ansprechpartner" htmlFor="contactName" error={errors.contactName?.message} required>
        <Input autoComplete="name" {...form.register("contactName")} />
      </Field>
      <Field label="Telefonnummer" htmlFor="phone" error={errors.phone?.message} required>
        <Input type="tel" autoComplete="tel" placeholder="+49 …" {...form.register("phone")} />
      </Field>
      <Field label="E-Mail des Betriebs" htmlFor="email" error={errors.email?.message} required className="sm:col-span-2">
        <Input type="email" autoComplete="email" {...form.register("email")} />
      </Field>
      <SelectField
        control={form.control}
        name="trade"
        label="Branche"
        error={errors.trade?.message}
        options={WORKSPACE_TRADES.map((t) => ({ value: t, label: WORKSPACE_TRADE[t] }))}
      />
      <SelectField
        control={form.control}
        name="timezone"
        label="Zeitzone"
        error={errors.timezone?.message}
        options={TIMEZONES.map((t) => ({ value: t, label: t }))}
      />
      <div className="sm:col-span-2">
        <Button type="submit" className="w-full sm:w-auto" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />}
          Betrieb anlegen und starten
        </Button>
      </div>
    </form>
  );
}
