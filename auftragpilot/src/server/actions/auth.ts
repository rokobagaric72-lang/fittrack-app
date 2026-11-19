"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ActionResult } from "@/lib/action-result";
import { publicEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ACTIVE_WORKSPACE_COOKIE, getSessionUser } from "@/server/auth/context";
import { UserFacingError, parseInput, runAction } from "@/server/errors";
import { logger } from "@/server/logger";
import { enforceRateLimit } from "@/server/request";
import {
  forgotPasswordSchema,
  loginSchema,
  onboardingSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/validation/auth";

function safeNext(next: unknown): string {
  // Nur relative, interne Pfade zulassen (Open-Redirect-Schutz)
  if (typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\")) {
    return next;
  }
  return "/dashboard";
}

export async function loginAction(input: unknown, next?: string): Promise<ActionResult> {
  const result = await runAction(async () => {
    const data = parseInput(loginSchema, input);
    await enforceRateLimit("login", 10, 15 * 60_000, data.email.toLowerCase());
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword({ email: data.email, password: data.password });
    if (error) {
      if (error.code === "email_not_confirmed") {
        throw new UserFacingError("Bitte bestätigen Sie zuerst Ihre E-Mail-Adresse über den Link in der Bestätigungs-E-Mail.");
      }
      // Bewusst unspezifisch (kein Hinweis, ob das Konto existiert)
      throw new UserFacingError("E-Mail-Adresse oder Passwort ist falsch.");
    }
    return { ok: true };
  });
  if (result.ok) redirect(safeNext(next));
  return result;
}

export async function registerAction(input: unknown, next?: string): Promise<ActionResult<{ needsConfirmation: boolean }>> {
  const target = next && next.startsWith("/einladung/") ? safeNext(next) : "/onboarding";
  const result = await runAction<{ needsConfirmation: boolean }>(async () => {
    const data = parseInput(registerSchema, input);
    await enforceRateLimit("register", 5, 60 * 60_000);
    const supabase = await createSupabaseServerClient();
    const { data: signUp, error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: { full_name: data.fullName },
        emailRedirectTo: `${publicEnv.appUrl}/auth/callback?next=${encodeURIComponent(target)}`,
      },
    });
    if (error) {
      logger.warn("signup_failed", { code: error.code });
      if (error.code === "weak_password") throw new UserFacingError("Das Passwort ist zu schwach.");
      if (error.code === "user_already_exists") {
        throw new UserFacingError("Registrierung nicht möglich. Haben Sie bereits ein Konto? Dann melden Sie sich an.");
      }
      throw new UserFacingError("Registrierung fehlgeschlagen. Bitte versuchen Sie es später erneut.");
    }
    return { ok: true, data: { needsConfirmation: !signUp.session } };
  });
  if (result.ok && result.data && !result.data.needsConfirmation) redirect(target);
  return result;
}

export async function forgotPasswordAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const data = parseInput(forgotPasswordSchema, input);
    await enforceRateLimit("forgot", 5, 60 * 60_000, data.email.toLowerCase());
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
      redirectTo: `${publicEnv.appUrl}/auth/callback?next=/passwort-zuruecksetzen`,
    });
    if (error) logger.warn("reset_request_failed", { code: error.code });
    // Immer gleiche Antwort (keine Konto-Enumeration)
    return {
      ok: true,
      message: "Falls ein Konto mit dieser Adresse existiert, haben wir Ihnen einen Link zum Zurücksetzen gesendet.",
    };
  });
}

export async function resetPasswordAction(input: unknown): Promise<ActionResult> {
  const result = await runAction(async () => {
    const data = parseInput(resetPasswordSchema, input);
    const session = await getSessionUser();
    if (!session) throw new UserFacingError("Der Link ist abgelaufen. Bitte fordern Sie einen neuen an.");
    const { error } = await session.supabase.auth.updateUser({ password: data.password });
    if (error) {
      if (error.code === "same_password") throw new UserFacingError("Bitte wählen Sie ein neues Passwort.");
      throw new UserFacingError("Passwort konnte nicht geändert werden.");
    }
    return { ok: true };
  });
  if (result.ok) redirect("/dashboard?hinweis=passwort-geaendert");
  return result;
}

export async function logoutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  const cookieStore = await cookies();
  cookieStore.delete(ACTIVE_WORKSPACE_COOKIE);
  redirect("/login");
}

export async function createWorkspaceAction(input: unknown): Promise<ActionResult> {
  const result = await runAction(async () => {
    const data = parseInput(onboardingSchema, input);
    await enforceRateLimit("create-workspace", 5, 60 * 60_000);
    const session = await getSessionUser();
    if (!session) throw new UserFacingError("Bitte melden Sie sich an.");
    const { data: wsId, error } = await session.supabase.rpc("create_workspace", {
      p_name: data.name,
      p_contact_name: data.contactName,
      p_email: data.email,
      p_phone: data.phone,
      p_trade: data.trade,
      p_timezone: data.timezone,
    });
    if (error || !wsId) {
      logger.warn("create_workspace_failed", { code: error?.code });
      throw new UserFacingError(error?.code === "P0001" ? error.message : "Workspace konnte nicht angelegt werden.");
    }
    const cookieStore = await cookies();
    cookieStore.set(ACTIVE_WORKSPACE_COOKIE, wsId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    return { ok: true };
  });
  if (result.ok) redirect("/dashboard?willkommen=1");
  return result;
}

export async function switchWorkspaceAction(workspaceId: string) {
  const session = await getSessionUser();
  if (!session) redirect("/login");
  // Mitgliedschaft prüfen, bevor die Präferenz gespeichert wird
  const { data } = await session.supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("workspace_id", workspaceId)
    .eq("user_id", session.user.id)
    .maybeSingle();
  if (data) {
    const cookieStore = await cookies();
    cookieStore.set(ACTIVE_WORKSPACE_COOKIE, workspaceId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  redirect("/dashboard");
}
