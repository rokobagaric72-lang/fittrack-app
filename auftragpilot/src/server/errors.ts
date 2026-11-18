import "server-only";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { AuthorizationError } from "@/server/auth/context";
import { logger } from "@/server/logger";

export class UserFacingError extends Error {
  constructor(
    message: string,
    public fieldErrors?: Record<string, string[] | undefined>,
  ) {
    super(message);
    this.name = "UserFacingError";
  }
}

type PgLikeError = { code?: string; message?: string } | null | undefined;

/** Übersetzt Datenbankfehler in verständliche Meldungen – ohne interne Details. */
export function dbErrorMessage(error: PgLikeError): string {
  switch (error?.code) {
    case "23505":
      return "Dieser Eintrag existiert bereits.";
    case "23514":
      return "Die Eingaben verletzen eine Geschäftsregel (z. B. Termin ohne Kundenbestätigung).";
    case "23503":
      return "Ein verknüpfter Datensatz wurde nicht gefunden oder gehört nicht zu diesem Betrieb.";
    case "42501":
      return "Keine Berechtigung für diese Aktion.";
    case "PGRST116":
      return "Datensatz nicht gefunden.";
    case "P0001":
    case "P0002":
    case "22023":
      // Eigene, deutschsprachige Fehlermeldungen aus SQL-Funktionen
      return error?.message ?? "Aktion nicht möglich.";
    default:
      return "Die Aktion konnte nicht gespeichert werden.";
  }
}

export function throwDb(error: PgLikeError): never {
  logger.warn("db_error", { code: error?.code });
  throw new UserFacingError(dbErrorMessage(error));
}

export function parseInput<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".") || "_";
      (fieldErrors[key] ??= []).push(issue.message);
    }
    throw new UserFacingError("Bitte prüfen Sie Ihre Eingaben.", fieldErrors);
  }
  return parsed.data;
}

/** Einheitliche Fehlerbehandlung für Server Actions. */
export async function runAction<T>(fn: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    return await fn();
  } catch (error) {
    unstable_rethrow(error); // redirect()/notFound() durchreichen
    if (error instanceof UserFacingError) {
      return { ok: false, error: error.message, fieldErrors: error.fieldErrors };
    }
    if (error instanceof AuthorizationError) {
      return { ok: false, error: error.message };
    }
    logger.error("action_failed", { name: error instanceof Error ? error.name : "unknown" });
    return { ok: false, error: "Ein unerwarteter Fehler ist aufgetreten. Bitte versuchen Sie es erneut." };
  }
}
