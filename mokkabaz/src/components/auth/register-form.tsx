"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { registerAction, type AuthState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Alert, Checkbox, Field, Input } from "@/components/ui/form";
import { cn } from "@/lib/cn";

export function RegisterForm({ referralCode }: { referralCode?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(registerAction, {});
  const [method, setMethod] = useState<"password" | "magic">("password");

  if (state.success) {
    return (
      <div className="space-y-3 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gold-400/25 text-2xl">✉️</div>
        <p className="font-display text-xl font-semibold">Bitte E-Mail bestätigen</p>
        <p className="text-sm text-coffee-800/80">{state.success}</p>
      </div>
    );
  }

  const v = state.values ?? {};
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="method" value={method} />
      {state.error && <Alert tone="error">{state.error}</Alert>}

      <Field label="Vor- und Nachname" htmlFor="full_name">
        <Input id="full_name" name="full_name" autoComplete="name" required defaultValue={v.full_name} placeholder="Lena Schmidt" />
      </Field>
      <Field label="E-Mail-Adresse" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" required defaultValue={v.email} placeholder="name@beispiel.de" />
      </Field>

      <div className="grid grid-cols-2 rounded-full bg-cream-200 p-1 text-sm font-semibold" role="tablist">
        {(["password", "magic"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={method === m}
            onClick={() => setMethod(m)}
            className={cn("rounded-full py-2 transition", method === m ? "bg-white shadow-soft" : "text-coffee-800/70")}
          >
            {m === "password" ? "Mit Passwort" : "Ohne Passwort"}
          </button>
        ))}
      </div>
      {method === "password" ? (
        <Field label="Passwort" htmlFor="password" hint="Mindestens 8 Zeichen.">
          <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
        </Field>
      ) : (
        <p className="text-sm text-coffee-800/75">Sie erhalten einen sicheren Login-Link per E-Mail.</p>
      )}

      <Field label="Geburtstag (optional)" htmlFor="birthday" hint="Für eine kleine Überraschung an Ihrem Ehrentag.">
        <Input id="birthday" name="birthday" type="date" defaultValue={v.birthday} max={new Date().toISOString().slice(0, 10)} />
      </Field>
      <Field label="Empfehlungscode (optional)" htmlFor="referral_code">
        <Input
          id="referral_code"
          name="referral_code"
          defaultValue={v.referral_code ?? referralCode}
          placeholder="MKB…"
          autoCapitalize="characters"
          className="uppercase"
        />
      </Field>

      <div className="space-y-3 pt-1">
        <Checkbox id="privacy" name="privacy" required>
          Ich habe die{" "}
          <Link href="/datenschutz" className="font-semibold underline underline-offset-2" target="_blank">
            Datenschutzerklärung
          </Link>{" "}
          gelesen und stimme der Verarbeitung meiner Daten für die Stempelkarte zu.
        </Checkbox>
        <Checkbox id="marketing" name="marketing">
          Ja, ich möchte über Aktionen und Neuigkeiten von Mokkabaz per E-Mail informiert werden (jederzeit widerrufbar).
        </Checkbox>
      </div>

      <Button type="submit" size="lg" className="w-full" loading={pending}>
        Stempelkarte erstellen
      </Button>
    </form>
  );
}
