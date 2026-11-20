"use client";

import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/forms/field";
import { handleActionResult } from "@/components/forms/server-errors";
import { loginAction } from "@/server/actions/auth";
import { loginSchema, type LoginInput } from "@/validation/auth";

export function LoginForm({ next, linkError }: { next?: string; linkError?: string }) {
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: LoginInput) {
    const result = await loginAction(values, next);
    handleActionResult(result, form.setError);
  }

  return (
    <form method="post" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {linkError && (
        <Alert variant="destructive">
          <AlertDescription>Der Link ist ungültig oder abgelaufen. Bitte versuchen Sie es erneut.</AlertDescription>
        </Alert>
      )}
      <Field label="E-Mail-Adresse" htmlFor="email" error={errors.email?.message}>
        <Input type="email" autoComplete="email" {...form.register("email")} />
      </Field>
      <Field label="Passwort" htmlFor="password" error={errors.password?.message}>
        <Input type="password" autoComplete="current-password" {...form.register("password")} />
      </Field>
      <div className="flex justify-end">
        <Link href="/passwort-vergessen" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
          Passwort vergessen?
        </Link>
      </div>
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="animate-spin" />}
        Anmelden
      </Button>
    </form>
  );
}
