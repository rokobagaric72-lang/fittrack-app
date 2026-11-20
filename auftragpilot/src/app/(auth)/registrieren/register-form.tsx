"use client";

import { useState } from "react";
import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MailCheck } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/forms/field";
import { handleActionResult } from "@/components/forms/server-errors";
import { registerAction } from "@/server/actions/auth";
import { registerSchema, type RegisterInput } from "@/validation/auth";

export function RegisterForm({ next, email }: { next?: string; email?: string }) {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", email: email ?? "", password: "", acceptTerms: false as unknown as true },
  });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: RegisterInput) {
    const result = await registerAction(values, next);
    if (handleActionResult(result, form.setError) && result.data?.needsConfirmation) {
      setSentTo(values.email);
    }
  }

  if (sentTo) {
    return (
      <Alert variant="success">
        <MailCheck />
        <AlertTitle>Bitte bestätigen Sie Ihre E-Mail-Adresse</AlertTitle>
        <AlertDescription>
          <p>
            Wir haben eine Bestätigungs-E-Mail an <strong>{sentTo}</strong> gesendet. Nach dem Klick auf den Link
            richten Sie Ihren Betrieb ein.
          </p>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <form method="post" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <Field label="Ihr Name" htmlFor="fullName" error={errors.fullName?.message}>
        <Input autoComplete="name" {...form.register("fullName")} />
      </Field>
      <Field label="E-Mail-Adresse" htmlFor="email" error={errors.email?.message}>
        <Input type="email" autoComplete="email" {...form.register("email")} />
      </Field>
      <Field
        label="Passwort"
        htmlFor="password"
        error={errors.password?.message}
        hint="Mindestens 10 Zeichen, Buchstaben und Ziffern."
      >
        <Input type="password" autoComplete="new-password" {...form.register("password")} />
      </Field>
      <div className="space-y-1.5">
        <div className="flex items-start gap-2.5">
          <Controller
            control={form.control}
            name="acceptTerms"
            render={({ field }) => (
              <Checkbox
                id="acceptTerms"
                className="mt-0.5"
                checked={field.value === true}
                onCheckedChange={(v) => field.onChange(v === true)}
                aria-invalid={errors.acceptTerms ? true : undefined}
              />
            )}
          />
          <label htmlFor="acceptTerms" className="text-sm leading-snug text-muted-foreground">
            Ich habe die{" "}
            <Link href="/datenschutz" target="_blank" className="text-primary underline underline-offset-4">
              Datenschutzhinweise
            </Link>{" "}
            gelesen.
          </label>
        </div>
        {errors.acceptTerms && <p className="text-xs font-medium text-destructive">{errors.acceptTerms.message}</p>}
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="animate-spin" />}
        Konto erstellen
      </Button>
    </form>
  );
}
