"use client";

import { useActionState, useState } from "react";
import { deleteAccountAction, type FormState } from "@/lib/actions/customer";
import { Button } from "@/components/ui/button";
import { Alert, Input } from "@/components/ui/form";

export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(deleteAccountAction, {});
  return (
    <div className="border-t border-sand-300/60 pt-5">
      <div className="font-semibold">Konto löschen</div>
      <p className="mt-1 text-sm text-coffee-800/75">
        Ihre Stempelkarte, alle Stempel und offenen Prämien werden unwiderruflich gelöscht.
      </p>
      {!open ? (
        <Button variant="secondary" size="sm" className="mt-3 text-danger-600" onClick={() => setOpen(true)}>
          Konto löschen …
        </Button>
      ) : (
        <form action={action} className="mt-3 space-y-3">
          {state.error && <Alert tone="error">{state.error}</Alert>}
          <label htmlFor="confirm" className="block text-sm">
            Zur Bestätigung <strong>LÖSCHEN</strong> eingeben:
          </label>
          <Input id="confirm" name="confirm" autoComplete="off" />
          <div className="flex gap-2">
            <Button type="submit" variant="danger" size="sm" loading={pending}>
              Endgültig löschen
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Abbrechen
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
