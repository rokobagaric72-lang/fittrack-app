"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { publicEnv, isSupabaseConfigured } from "@/lib/env";
import type { AppRole } from "@/lib/types";

export interface AuthState {
  error?: string;
  success?: string;
  values?: Record<string, string>;
}

const NOT_CONFIGURED = "Supabase ist noch nicht konfiguriert. Bitte .env.local ausfüllen (siehe README).";

async function siteOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return host ? `${proto}://${host}` : publicEnv.siteUrl;
}

/** Nur relative, interne Weiterleitungsziele zulassen (Open-Redirect-Schutz). */
function safeNext(value: FormDataEntryValue | null, fallback: string) {
  const v = typeof value === "string" ? value : "";
  return v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : fallback;
}

function translateAuthError(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "E-Mail oder Passwort ist falsch.";
  if (m.includes("email not confirmed")) return "Bitte bestätigen Sie zuerst Ihre E-Mail-Adresse (Link im Postfach).";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "Für diese E-Mail-Adresse existiert bereits ein Konto. Bitte melden Sie sich an.";
  if (m.includes("rate limit") || m.includes("security purposes"))
    return "Zu viele Versuche. Bitte warten Sie einen Moment und versuchen Sie es erneut.";
  if (m.includes("password")) return "Das Passwort erfüllt die Anforderungen nicht (mind. 8 Zeichen).";
  if (m.includes("signups not allowed") || m.includes("user not found"))
    return "Zu dieser E-Mail-Adresse gibt es noch kein Konto. Bitte registrieren Sie sich zuerst.";
  return "Das hat leider nicht geklappt. Bitte versuchen Sie es erneut.";
}

const RegisterSchema = z.object({
  full_name: z.string().trim().min(2, "Bitte geben Sie Ihren Namen an.").max(120),
  email: z.email("Bitte geben Sie eine gültige E-Mail-Adresse an.").max(200),
  password: z.string().max(72).optional(),
  birthday: z
    .string()
    .optional()
    .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), "Ungültiges Geburtsdatum."),
  referral_code: z.string().trim().max(20).optional(),
  privacy: z.literal("on", { message: "Bitte stimmen Sie der Datenschutzerklärung zu." }),
  marketing: z.string().optional(),
  method: z.enum(["password", "magic"]),
});

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const values = Object.fromEntries(
    ["full_name", "email", "birthday", "referral_code", "method"].map((k) => [k, String(formData.get(k) ?? "")]),
  );
  if (!isSupabaseConfigured()) return { error: NOT_CONFIGURED, values };
  const parsed = RegisterSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, values };
  const d = parsed.data;
  if (d.method === "password" && (!d.password || d.password.length < 8)) {
    return { error: "Bitte wählen Sie ein Passwort mit mindestens 8 Zeichen.", values };
  }

  const supabase = await createClient();
  const origin = await siteOrigin();
  const metadata = {
    full_name: d.full_name,
    birthday: d.birthday || null,
    referral_code: d.referral_code?.toUpperCase() || null,
    privacy_accepted: true,
    marketing_consent: d.marketing === "on",
  };
  const emailRedirectTo = `${origin}/auth/callback?next=/karte`;

  if (d.method === "password") {
    const { data, error } = await supabase.auth.signUp({
      email: d.email,
      password: d.password!,
      options: { data: metadata, emailRedirectTo },
    });
    if (error) return { error: translateAuthError(error.message), values };
    // Ist die E-Mail-Bestätigung deaktiviert, gibt es sofort eine Session.
    if (data.session) redirect("/karte?willkommen=1");
    // Bereits existierendes Konto: Supabase liefert aus Datenschutzgründen keinen Fehler
    if (data.user && data.user.identities?.length === 0) {
      return { error: translateAuthError("already registered"), values };
    }
    return {
      success: `Fast geschafft! Wir haben Ihnen eine E-Mail an ${d.email} geschickt. Bitte bestätigen Sie Ihre Adresse über den Link.`,
    };
  }

  const { error } = await supabase.auth.signInWithOtp({
    email: d.email,
    options: { data: metadata, emailRedirectTo, shouldCreateUser: true },
  });
  if (error) return { error: translateAuthError(error.message), values };
  return { success: `Ihr Anmeldelink ist unterwegs an ${d.email}. Öffnen Sie ihn auf diesem Gerät.` };
}

const LoginSchema = z.object({
  email: z.email("Bitte geben Sie eine gültige E-Mail-Adresse an."),
  password: z.string().max(72).optional(),
  method: z.enum(["password", "magic"]),
  next: z.string().optional(),
  area: z.enum(["customer", "staff", "admin"]),
});

const AREA_HOME: Record<"customer" | "staff" | "admin", string> = {
  customer: "/karte",
  staff: "/mitarbeiter",
  admin: "/admin",
};

const AREA_ROLES: Record<"customer" | "staff" | "admin", AppRole[]> = {
  customer: ["customer", "staff", "admin"],
  staff: ["staff", "admin"],
  admin: ["admin"],
};

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const values = { email: String(formData.get("email") ?? ""), method: String(formData.get("method") ?? "password") };
  if (!isSupabaseConfigured()) return { error: NOT_CONFIGURED, values };
  const parsed = LoginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, values };
  const d = parsed.data;
  const next = safeNext(formData.get("next"), AREA_HOME[d.area]);
  const supabase = await createClient();

  if (d.method === "magic") {
    if (d.area !== "customer") return { error: "Mitarbeiter melden sich bitte mit Passwort an.", values };
    const origin = await siteOrigin();
    const { error } = await supabase.auth.signInWithOtp({
      email: d.email,
      options: { shouldCreateUser: false, emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    // Keine Auskunft darüber, ob ein Konto existiert (User-Enumeration vermeiden)
    if (error && !error.message.toLowerCase().includes("signups not allowed")) {
      return { error: translateAuthError(error.message), values };
    }
    return { success: `Falls ein Konto zu ${d.email} existiert, ist Ihr Anmeldelink jetzt unterwegs.` };
  }

  if (!d.password) return { error: "Bitte geben Sie Ihr Passwort ein.", values };
  const { data, error } = await supabase.auth.signInWithPassword({ email: d.email, password: d.password });
  if (error || !data.user) return { error: translateAuthError(error?.message ?? ""), values };

  const { data: profile } = await createAdminClient()
    .from("profiles")
    .select("role, is_blocked")
    .eq("id", data.user.id)
    .maybeSingle();
  const allowed = AREA_ROLES[d.area];
  if (!profile || !allowed.includes(profile.role)) {
    await supabase.auth.signOut();
    return { error: "Dieses Konto hat keinen Zugang zu diesem Bereich.", values };
  }
  if (profile.is_blocked && d.area !== "customer") {
    await supabase.auth.signOut();
    return { error: "Dieses Konto ist gesperrt.", values };
  }
  redirect(next);
}

export async function logoutAction(formData: FormData) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(safeNext(formData.get("next"), "/"));
}
