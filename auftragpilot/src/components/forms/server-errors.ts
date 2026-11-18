import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/action-result";

/** Überträgt serverseitige Validierungsfehler in das Formular und zeigt einen Toast. */
export function handleActionResult<T extends FieldValues, R>(
  result: ActionResult<R> | undefined,
  setError?: UseFormSetError<T>,
  successMessage?: string,
): result is { ok: true; data?: R; message?: string } {
  if (!result) return false;
  if (result.ok) {
    const msg = result.message ?? successMessage;
    if (msg) toast.success(msg);
    return true;
  }
  if (result.fieldErrors && setError) {
    for (const [key, messages] of Object.entries(result.fieldErrors)) {
      if (messages?.[0] && key !== "_") setError(key as Path<T>, { type: "server", message: messages[0] });
    }
  }
  toast.error(result.error);
  return false;
}
