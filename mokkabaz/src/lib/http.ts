import "server-only";
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { AuthError } from "@/lib/auth";
import { publicEnv } from "@/lib/env";

export function json<T>(data: T, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function fail(error: string, message: string, status = 400, extra: Record<string, unknown> = {}) {
  return json({ ok: false, error, message, ...extra }, status);
}

/**
 * CSRF-Schutz für JSON-APIs: nur gleiche Origin und echter JSON-Body.
 * (Cross-Site-Formulare können keinen application/json-Content-Type senden.)
 */
export async function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const allowed = new Set([publicEnv.siteUrl]);
  if (host) {
    allowed.add(`https://${host}`);
    allowed.add(`http://${host}`);
  }
  if (!origin || !allowed.has(origin)) throw new AuthError(403, "Ungültige Herkunft der Anfrage.");
  if (request.method !== "GET" && !request.headers.get("content-type")?.includes("application/json")) {
    throw new AuthError(403, "Ungültiger Inhaltstyp.");
  }
}

export async function clientIp(): Promise<string | null> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  return (fwd ? fwd.split(",")[0].trim() : h.get("x-real-ip")) || null;
}

export function handleRouteError(err: unknown) {
  if (err instanceof AuthError) return fail(err.status === 401 ? "unauthorized" : "forbidden", err.message, err.status);
  console.error("[api]", err);
  return fail("server_error", "Unerwarteter Fehler. Bitte erneut versuchen.", 500);
}
