import "server-only";
import { serverEnv } from "@/server/env";
import { safeEqualHex, sha256Hex } from "@/server/crypto";

/** Prüft "Authorization: Bearer <CRON_SECRET>" (so sendet es Vercel Cron). */
export function isAuthorizedCron(request: Request): boolean {
  const secret = serverEnv().CRON_SECRET;
  if (!secret) return false;
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  return token.length > 0 && safeEqualHex(sha256Hex(token), sha256Hex(secret));
}
