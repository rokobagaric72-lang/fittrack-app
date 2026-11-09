"use client";

import { useActionState } from "react";
import { updateProfileAction, type FormState } from "@/lib/actions/customer";
import { Button } from "@/components/ui/button";
import { Alert, Checkbox, Field, Input } from "@/components/ui/form";

export function ProfileForm({
  fullName,
  email,
  birthday,
  marketing,
}: {
  fullName: string;
  email: string;
  birthday: string | null;
  marketing: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfileAction, {});
  return (
    <form action={action} className="space-y-4">
      {state.error && <Alert tone="error">{state.error}</Alert>}
      {state.success && <Alert tone="success">{state.success}</Alert>}
      <Field label="Name" htmlFor="full_name">
        <Input id="full_name" name="full_name" defaultValue={fullName} required autoComplete="name" />
      </Field>
      <Field label="E-Mail-Adresse" htmlFor="email" hint="Zum Ändern der E-Mail-Adresse wenden Sie sich bitte an uns.">
        <Input id="email" value={email} disabled readOnly />
      </Field>
      <Field label="Geburtstag" htmlFor="birthday" hint="Optional – für Ihr Geburtstagsgeschenk.">
        <Input id="birthday" name="birthday" type="date" defaultValue={birthday ?? ""} max={new Date().toISOString().slice(0, 10)} />
      </Field>
      <Checkbox id="marketing" name="marketing" defaultChecked={marketing}>
        Newsletter & Aktionen per E-Mail erhalten
      </Checkbox>
      <Button type="submit" loading={pending}>
        Speichern
      </Button>
    </form>
  );
}
