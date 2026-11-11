"use client";

import { useActionState, useState } from "react";
import { loginAction, type AuthState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Alert, Field, Input } from "@/components/ui/form";
import { cn } from "@/lib/cn";

export function LoginForm({
  area,
  next,
  initialError,
  allowMagicLink = true,
}: {
  area: "customer" | "staff" | "admin";
  next?: string;
  initialError?: string;
  allowMagicLink?: boolean;
}) {
  const [state, action, pending] = useActionState<AuthState, FormData>(loginAction, {
    error: initialError,
  });
  const [method, setMethod] = useState<"password" | "magic">(
    (state.values?.method as "password" | "magic") ?? "password",
  );

  if (state.success) {
    return (
      <div className="space-y-3 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gold-400/25 text-2xl">✉️</div>
        <p className="font-display text-xl font-semibold">Schauen Sie in Ihr Postfach</p>
        <p className="text-sm text-coffee-800/80">{state.success}</p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="area" value={area} />
      <input type="hidden" name="method" value={method} />
      {next && <input type="hidden" name="next" value={next} />}

      {allowMagicLink && (
        <div className="grid grid-cols-2 rounded-full bg-cream-200 p-1 text-sm font-semibold" role="tablist">
          {(["password", "magic"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={method === m}
              onClick={() => setMethod(m)}
              className={cn(
                "rounded-full py-2 transition",
                method === m ? "bg-white text-espresso-900 shadow-soft" : "text-coffee-800/70",
              )}
            >
              {m === "password" ? "Passwort" : "Login-Link"}
            </button>
          ))}
        </div>
      )}

      {state.error && <Alert tone="error">{state.error}</Alert>}

      <Field label="E-Mail-Adresse" htmlFor="email">
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          defaultValue={state.values?.email}
          placeholder="name@beispiel.de"
        />
      </Field>

      {method === "password" ? (
        <Field label="Passwort" htmlFor="password">
          <Input id="password" name="password" type="password" autoComplete="current-password" required minLength={8} />
        </Field>
      ) : (
        <p className="text-sm text-coffee-800/75">
          Wir senden Ihnen einen sicheren Einmal-Link per E-Mail – ganz ohne Passwort.
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" loading={pending}>
        {method === "password" ? "Anmelden" : "Login-Link senden"}
      </Button>
    </form>
  );
}
