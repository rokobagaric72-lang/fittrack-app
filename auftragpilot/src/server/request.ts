import "server-only";
import { headers } from "next/headers";
import { rateLimit } from "@/lib/rate-limit";
import { UserFacingError } from "@/server/errors";

export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/** Rate Limit für sensible Aktionen (Login, Registrierung, Einladungen …). */
export async function enforceRateLimit(scope: string, limit: number, windowMs: number, extraKey = "") {
  const ip = await clientIp();
  const result = rateLimit(`${scope}:${ip}:${extraKey}`, limit, windowMs);
  if (!result.ok) {
    throw new UserFacingError(
      `Zu viele Versuche. Bitte warten Sie ${result.retryAfterSeconds} Sekunden und versuchen Sie es erneut.`,
    );
  }
}
