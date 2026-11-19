"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { PLANS, type PlanId } from "@/config/plans";
import type { ActionResult } from "@/lib/action-result";
import { publicEnv } from "@/lib/env";
import { nullIfEmpty } from "@/lib/format";
import { createSupabaseAdminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isEmailConfigured, renderEmail, sendEmail } from "@/integrations/email/resend";
import { ACTIVE_WORKSPACE_COOKIE, actionContext, getSessionUser } from "@/server/auth/context";
import { audit } from "@/server/audit";
import { randomToken, sha256Hex } from "@/server/crypto";
import { UserFacingError, parseInput, runAction, throwDb } from "@/server/errors";
import { enforceRateLimit } from "@/server/request";
import { uuidSchema } from "@/validation/common";
import {
  accountSchema,
  changePasswordSchema,
  inviteSchema,
  notificationPrefsSchema,
  openingHoursSchema,
  retentionSchema,
  workspaceProfileSchema,
} from "@/validation/settings";

export async function updateWorkspaceProfileAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("workspace.update");
    const d = parseInput(workspaceProfileSchema, input);
    const { error } = await ctx.supabase.from("workspaces").update({
      name: d.name, contact_name: nullIfEmpty(d.contactName), email: nullIfEmpty(d.email)?.toLowerCase() ?? null,
      phone: nullIfEmpty(d.phone), trade: d.trade, timezone: d.timezone, street: nullIfEmpty(d.street),
      postal_code: nullIfEmpty(d.postalCode), city: nullIfEmpty(d.city),
    }).eq("id", ctx.workspace.id);
    if (error) throwDb(error);
    await audit(ctx, "workspace.profile_updated", "workspace", ctx.workspace.id);
    revalidatePath("/", "layout");
    return { ok: true, message: "Unternehmensprofil gespeichert." };
  });
}

export async function updateOpeningHoursAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("workspace.update");
    const d = parseInput(openingHoursSchema, input);
    const hours = Object.fromEntries(
      Object.entries(d).map(([day, v]) => [day, v.open ? [{ open: v.from, close: v.to }] : []]),
    );
    const { error } = await ctx.supabase.from("workspaces").update({ opening_hours: hours }).eq("id", ctx.workspace.id);
    if (error) throwDb(error);
    revalidatePath("/einstellungen/oeffnungszeiten");
    return { ok: true, message: "Öffnungszeiten gespeichert." };
  });
}

// -----------------------------------------------------------------------------
// Team & Einladungen
// -----------------------------------------------------------------------------
export type InviteResult = { link: string; emailSent: boolean };

export async function inviteMemberAction(input: unknown): Promise<ActionResult<InviteResult>> {
  return runAction<InviteResult>(async () => {
    const ctx = await actionContext("members.manage");
    const d = parseInput(inviteSchema, input);
    await enforceRateLimit("invite", 20, 60 * 60_000, ctx.workspace.id);
    const email = d.email.toLowerCase();

    const [{ count: members }, { count: openInvites }, { data: sub }, { data: existing }] = await Promise.all([
      ctx.supabase.from("workspace_members").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id),
      ctx.supabase.from("workspace_invitations").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspace.id)
        .is("accepted_at", null).is("revoked_at", null).gt("expires_at", new Date().toISOString()),
      ctx.supabase.from("subscriptions").select("plan").eq("workspace_id", ctx.workspace.id).single(),
      ctx.supabase.from("workspace_members").select("id, profile:profiles!inner(email)").eq("workspace_id", ctx.workspace.id)
        .eq("profile.email", email),
    ]);
    if ((existing ?? []).length > 0) throw new UserFacingError("Diese Person ist bereits Mitglied.");
    const seats = PLANS[(sub?.plan ?? "starter") as PlanId].limits.seats;
    if ((members ?? 0) + (openInvites ?? 0) >= seats) {
      throw new UserFacingError(`Ihr Tarif erlaubt ${seats} Nutzer. Bitte Tarif wechseln oder offene Einladungen zurückziehen.`);
    }

    const token = randomToken(32);
    const { error } = await ctx.supabase.from("workspace_invitations").insert({
      workspace_id: ctx.workspace.id, email, role: d.role, token_hash: sha256Hex(token), invited_by: ctx.user.id,
    });
    if (error) {
      if (error.code === "23505") throw new UserFacingError("Für diese E-Mail-Adresse besteht bereits eine offene Einladung.");
      throwDb(error);
    }
    const link = `${publicEnv.appUrl}/einladung/${token}`;
    let emailSent = false;
    if (isEmailConfigured()) {
      const content = renderEmail({
        title: `Einladung zu ${ctx.workspace.name}`,
        paragraphs: [
          `${ctx.profile.full_name ?? ctx.user.email} lädt Sie ein, AuftragPilot AI für ${ctx.workspace.name} zu nutzen.`,
          "Die Einladung ist 7 Tage gültig.",
        ],
        cta: { label: "Einladung annehmen", url: link },
      });
      emailSent = (await sendEmail(email, `Einladung zu ${ctx.workspace.name}`, content)).sent;
    }
    await audit(ctx, "member.invited", "workspace_invitation", undefined, { role: d.role });
    revalidatePath("/einstellungen/team");
    return { ok: true, data: { link, emailSent } };
  });
}

export async function revokeInvitationAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("members.manage");
    const invId = parseInput(uuidSchema, id);
    const { error } = await ctx.supabase.from("workspace_invitations").update({ revoked_at: new Date().toISOString() })
      .eq("workspace_id", ctx.workspace.id).eq("id", invId);
    if (error) throwDb(error);
    await audit(ctx, "member.invitation_revoked", "workspace_invitation", invId);
    revalidatePath("/einstellungen/team");
    return { ok: true, message: "Einladung zurückgezogen." };
  });
}

const roleInput = z.object({ userId: z.uuid(), role: z.enum(["owner", "member"]) });

export async function changeMemberRoleAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("members.manage");
    const { userId, role } = parseInput(roleInput, input);
    const { data, error } = await ctx.supabase.from("workspace_members").update({ role })
      .eq("workspace_id", ctx.workspace.id).eq("user_id", userId).select("id").maybeSingle();
    if (error) throwDb(error);
    if (!data) throw new UserFacingError("Mitglied nicht gefunden.");
    await audit(ctx, "member.role_changed", "workspace_member", userId, { role });
    revalidatePath("/einstellungen/team");
    return { ok: true, message: "Rolle geändert." };
  });
}

export async function removeMemberAction(userId: string): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("members.manage");
    const id = parseInput(uuidSchema, userId);
    if (id === ctx.user.id) throw new UserFacingError("Sie können sich nicht selbst entfernen. Nutzen Sie „Workspace verlassen“.");
    const { data, error } = await ctx.supabase.from("workspace_members").delete()
      .eq("workspace_id", ctx.workspace.id).eq("user_id", id).select("id").maybeSingle();
    if (error) throwDb(error);
    if (!data) throw new UserFacingError("Mitglied nicht gefunden.");
    await audit(ctx, "member.removed", "workspace_member", id);
    revalidatePath("/einstellungen/team");
    return { ok: true, message: "Mitglied entfernt." };
  });
}

export async function leaveWorkspaceAction(): Promise<ActionResult> {
  const result = await runAction(async () => {
    const ctx = await actionContext();
    const { error } = await ctx.supabase.from("workspace_members").delete()
      .eq("workspace_id", ctx.workspace.id).eq("user_id", ctx.user.id);
    if (error) throwDb(error);
    (await cookies()).delete(ACTIVE_WORKSPACE_COOKIE);
    return { ok: true };
  });
  if (result.ok) redirect("/dashboard");
  return result;
}

export async function acceptInvitationAction(token: string): Promise<ActionResult> {
  const result = await runAction(async () => {
    const session = await getSessionUser();
    if (!session) throw new UserFacingError("Bitte melden Sie sich an.");
    await enforceRateLimit("accept-invite", 10, 15 * 60_000);
    const t = parseInput(z.string().min(20).max(100), token);
    const { data: wsId, error } = await session.supabase.rpc("accept_invitation", { p_token: t });
    if (error || !wsId) throw new UserFacingError(error?.message ?? "Einladung ungültig oder abgelaufen.");
    (await cookies()).set(ACTIVE_WORKSPACE_COOKIE, wsId, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365,
    });
    return { ok: true };
  });
  if (result.ok) redirect("/dashboard?willkommen=1");
  return result;
}

// -----------------------------------------------------------------------------
// Benachrichtigungen
// -----------------------------------------------------------------------------
export async function saveNotificationPrefsAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext();
    const d = parseInput(notificationPrefsSchema, input);
    const anyEmail = d.emailNewInquiry || d.emailUrgent || d.emailCallbacksDue;
    const { data: current } = await ctx.supabase.from("notification_preferences").select("email_consent_at")
      .eq("workspace_id", ctx.workspace.id).eq("user_id", ctx.user.id).maybeSingle();
    const { error } = await ctx.supabase.from("notification_preferences").upsert({
      workspace_id: ctx.workspace.id,
      user_id: ctx.user.id,
      email_new_inquiry: d.emailNewInquiry,
      email_urgent: d.emailUrgent,
      email_callbacks_due: d.emailCallbacksDue,
      email_consent_at: anyEmail && d.consent ? (current?.email_consent_at ?? new Date().toISOString()) : null,
    });
    if (error) throwDb(error);
    await audit(ctx, anyEmail ? "notifications.email_consent_given" : "notifications.email_disabled", "workspace_member", ctx.user.id);
    revalidatePath("/einstellungen/benachrichtigungen");
    return { ok: true, message: "Benachrichtigungen gespeichert." };
  });
}

// -----------------------------------------------------------------------------
// Datenschutz
// -----------------------------------------------------------------------------
export async function updateRetentionAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("workspace.update");
    const d = parseInput(retentionSchema, input);
    const { error } = await ctx.supabase.from("workspaces").update({
      transcript_retention_days: Number(d.transcriptRetentionDays), data_retention_days: Number(d.dataRetentionDays),
    }).eq("id", ctx.workspace.id);
    if (error) throwDb(error);
    await audit(ctx, "privacy.retention_updated", "workspace", ctx.workspace.id, {
      transcript_days: Number(d.transcriptRetentionDays), data_days: Number(d.dataRetentionDays),
    });
    revalidatePath("/einstellungen/datenschutz");
    return { ok: true, message: "Aufbewahrungsfristen gespeichert." };
  });
}

export async function deleteWorkspaceAction(confirmName: string): Promise<ActionResult> {
  const result = await runAction(async () => {
    const ctx = await actionContext("workspace.delete");
    await enforceRateLimit("delete-workspace", 3, 60 * 60_000);
    if (confirmName.trim() !== ctx.workspace.name) throw new UserFacingError("Der eingegebene Name stimmt nicht überein.");
    const { data: sub } = await ctx.supabase.from("subscriptions").select("status, stripe_subscription_id").eq("workspace_id", ctx.workspace.id).single();
    if (sub?.stripe_subscription_id && ["active", "trialing", "past_due"].includes(sub.status)) {
      throw new UserFacingError("Bitte kündigen Sie zuerst das Abonnement im Kundenportal.");
    }
    const { error } = await ctx.supabase.from("workspaces").delete().eq("id", ctx.workspace.id);
    if (error) throwDb(error);
    if (isAdminClientConfigured()) {
      await createSupabaseAdminClient().from("audit_logs").insert({
        actor_id: ctx.user.id, action: "workspace.deleted", entity_type: "workspace", entity_id: ctx.workspace.id,
      });
    }
    (await cookies()).delete(ACTIVE_WORKSPACE_COOKIE);
    return { ok: true };
  });
  if (result.ok) redirect("/dashboard");
  return result;
}

// -----------------------------------------------------------------------------
// Konto
// -----------------------------------------------------------------------------
export async function updateAccountAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const session = await getSessionUser();
    if (!session) throw new UserFacingError("Bitte melden Sie sich an.");
    const d = parseInput(accountSchema, input);
    const { error } = await session.supabase.from("profiles").update({ full_name: d.fullName, phone: nullIfEmpty(d.phone) })
      .eq("id", session.user.id);
    if (error) throwDb(error);
    revalidatePath("/", "layout");
    return { ok: true, message: "Konto gespeichert." };
  });
}

export async function changePasswordAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const session = await getSessionUser();
    if (!session) throw new UserFacingError("Bitte melden Sie sich an.");
    const d = parseInput(changePasswordSchema, input);
    await enforceRateLimit("change-password", 5, 15 * 60_000, session.user.id);
    // Re-Authentifizierung mit dem aktuellen Passwort
    const supabase = await createSupabaseServerClient();
    const { error: authErr } = await supabase.auth.signInWithPassword({ email: session.user.email, password: d.current });
    if (authErr) throw new UserFacingError("Das aktuelle Passwort ist falsch.", { current: ["Falsches Passwort"] });
    const { error } = await supabase.auth.updateUser({ password: d.password });
    if (error) throw new UserFacingError("Passwort konnte nicht geändert werden.");
    return { ok: true, message: "Passwort geändert." };
  });
}

export async function deleteAccountAction(confirmEmail: string): Promise<ActionResult> {
  const result = await runAction(async () => {
    const session = await getSessionUser();
    if (!session) throw new UserFacingError("Bitte melden Sie sich an.");
    if (!isAdminClientConfigured()) throw new UserFacingError("Kontolöschung ist nicht konfiguriert (Service-Role-Schlüssel fehlt).");
    if (confirmEmail.trim().toLowerCase() !== session.user.email.toLowerCase()) {
      throw new UserFacingError("Die eingegebene E-Mail-Adresse stimmt nicht überein.");
    }
    const admin = createSupabaseAdminClient();
    const { data: memberships } = await admin.from("workspace_members").select("workspace_id, role").eq("user_id", session.user.id);
    for (const m of memberships ?? []) {
      if (m.role !== "owner") continue;
      const { data: others } = await admin.from("workspace_members").select("user_id, role").eq("workspace_id", m.workspace_id).neq("user_id", session.user.id);
      if ((others ?? []).length === 0) {
        // Alleiniger Nutzer → Workspace wird mit gelöscht
        await admin.from("workspaces").delete().eq("id", m.workspace_id);
      } else if (!(others ?? []).some((o) => o.role === "owner")) {
        throw new UserFacingError("Sie sind alleiniger Inhaber eines Betriebs mit weiteren Mitarbeitern. Bitte übertragen Sie zuerst die Inhaberrolle.");
      }
    }
    await admin.from("audit_logs").insert({ action: "account.deleted", entity_type: "profile", entity_id: session.user.id });
    const { error } = await admin.auth.admin.deleteUser(session.user.id);
    if (error) throw new UserFacingError("Konto konnte nicht gelöscht werden.");
    await session.supabase.auth.signOut();
    (await cookies()).delete(ACTIVE_WORKSPACE_COOKIE);
    return { ok: true };
  });
  if (result.ok) redirect("/login?hinweis=konto-geloescht");
  return result;
}
