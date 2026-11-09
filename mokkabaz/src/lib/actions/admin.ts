"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { assertRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { errorMessage } from "@/lib/messages";
import { berlinToUtc } from "@/lib/format";
import { after } from "next/server";
import { notifyWalletUpdate } from "@/lib/wallet/apple";

export interface ActionState {
  error?: string;
  success?: string;
  ts?: number;
}

async function ctx() {
  const session = await assertRole(["admin"]);
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() ?? null;
  return { session, admin: createAdminClient(), ip };
}

async function audit(actor: string, action: string, targetType: string, targetId: string | null, details: object, ip: string | null) {
  await createAdminClient().rpc("_audit", {
    p_actor: actor,
    p_action: action,
    p_target_type: targetType,
    p_target_id: targetId,
    p_details: details,
    p_ip: ip,
  });
}

function rpcResult(data: { ok?: boolean; error?: string } | null, success: string): ActionState {
  if (!data?.ok) return { error: errorMessage(data?.error), ts: Date.now() };
  return { success, ts: Date.now() };
}

const uuid = z.uuid();

/* ---------------- Kunden ---------------- */

export async function adjustStampsAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { session, admin, ip } = await ctx();
  const parsed = z
    .object({
      customerId: uuid,
      delta: z.coerce.number().int().min(-50).max(50).refine((n) => n !== 0, "Bitte eine Anzahl ungleich 0 angeben."),
      reason: z.string().trim().min(3, "Bitte eine Begründung angeben (mind. 3 Zeichen).").max(200),
    })
    .safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, ts: Date.now() };
  const { data, error } = await admin.rpc("admin_adjust_stamps", {
    p_admin_id: session.userId,
    p_customer_id: parsed.data.customerId,
    p_delta: parsed.data.delta,
    p_reason: parsed.data.reason,
    p_ip: ip,
  });
  if (error) return { error: "Datenbankfehler.", ts: Date.now() };
  revalidatePath(`/admin/kunden/${parsed.data.customerId}`);
  if (data?.ok) after(() => notifyWalletUpdate({ customerId: parsed.data.customerId }));
  const n = parsed.data.delta;
  return rpcResult(data, n > 0 ? `${n} Stempel gutgeschrieben.` : `${-n} Stempel entfernt.`);
}

export async function setBlockedAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { session, admin, ip } = await ctx();
  const parsed = z
    .object({ userId: uuid, blocked: z.enum(["true", "false"]), reason: z.string().max(200).optional() })
    .safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: "Ungültige Anfrage.", ts: Date.now() };
  const blocked = parsed.data.blocked === "true";
  const { data } = await admin.rpc("admin_set_blocked", {
    p_admin_id: session.userId,
    p_user_id: parsed.data.userId,
    p_blocked: blocked,
    p_reason: parsed.data.reason ?? "",
    p_ip: ip,
  });
  revalidatePath("/admin", "layout");
  return rpcResult(data, blocked ? "Konto gesperrt." : "Konto entsperrt.");
}

export async function setRoleAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { session, admin, ip } = await ctx();
  const parsed = z
    .object({ userId: uuid, role: z.enum(["customer", "staff", "admin"]) })
    .safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: "Ungültige Rolle.", ts: Date.now() };
  const { data } = await admin.rpc("admin_set_role", {
    p_admin_id: session.userId,
    p_user_id: parsed.data.userId,
    p_role: parsed.data.role,
    p_ip: ip,
  });
  revalidatePath("/admin", "layout");
  return rpcResult(data, "Rolle geändert.");
}

export async function grantRewardAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { session, admin, ip } = await ctx();
  const parsed = z
    .object({ customerId: uuid, rewardId: uuid, note: z.string().max(200).optional() })
    .safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: "Bitte eine Prämie auswählen.", ts: Date.now() };
  const { data } = await admin.rpc("admin_grant_reward", {
    p_admin_id: session.userId,
    p_customer_id: parsed.data.customerId,
    p_reward_id: parsed.data.rewardId,
    p_note: parsed.data.note ?? "",
    p_ip: ip,
  });
  revalidatePath(`/admin/kunden/${parsed.data.customerId}`);
  if (data?.ok) after(() => notifyWalletUpdate({ customerId: parsed.data.customerId }));
  return rpcResult(data, "Gutschein vergeben – der Kunde wurde benachrichtigt.");
}

export async function cancelRewardAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { session, admin, ip } = await ctx();
  const parsed = z
    .object({ customerRewardId: uuid, customerId: uuid, reason: z.string().max(200).optional() })
    .safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: "Ungültige Anfrage.", ts: Date.now() };
  const { data } = await admin.rpc("admin_cancel_reward", {
    p_admin_id: session.userId,
    p_customer_reward_id: parsed.data.customerRewardId,
    p_reason: parsed.data.reason ?? "",
    p_ip: ip,
  });
  revalidatePath(`/admin/kunden/${parsed.data.customerId}`);
  if (data?.ok) after(() => notifyWalletUpdate({ customerId: parsed.data.customerId }));
  return rpcResult(data, "Prämie storniert.");
}

export async function revokeWalletAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { session, admin, ip } = await ctx();
  const id = uuid.safeParse(fd.get("customerId"));
  if (!id.success) return { error: "Ungültige Anfrage.", ts: Date.now() };
  const { data } = await admin.rpc("admin_revoke_wallet", { p_admin_id: session.userId, p_customer_id: id.data, p_ip: ip });
  if (data?.ok) after(() => notifyWalletUpdate({ customerId: id.data }));
  revalidatePath(`/admin/kunden/${id.data}`);
  return rpcResult(data, "Wallet-Pass widerrufen. Der alte Barcode ist ungültig, installierte Pässe erhalten automatisch einen neuen.");
}

/* ---------------- Belohnungen ---------------- */

const RewardSchema = z.object({
  id: z.union([uuid, z.literal("")]).optional(),
  title: z.string().trim().min(2, "Titel zu kurz.").max(80),
  description: z.string().trim().max(300).default(""),
  stamps_required: z.coerce.number().int().min(1, "Mindestens 1 Stempel.").max(50, "Höchstens 50 Stempel."),
  active: z.string().optional(),
  primary: z.string().optional(),
});

export async function saveRewardAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { session, admin, ip } = await ctx();
  const parsed = RewardSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, ts: Date.now() };
  const { id, primary, active, ...rest } = parsed.data;
  const row = { ...rest, active: active === "on" };
  let rewardId = id || null;
  if (rewardId) {
    const { error } = await admin.from("rewards").update(row).eq("id", rewardId);
    if (error) return { error: "Speichern fehlgeschlagen.", ts: Date.now() };
  } else {
    const { data, error } = await admin.from("rewards").insert(row).select("id").single();
    if (error) return { error: "Anlegen fehlgeschlagen.", ts: Date.now() };
    rewardId = data.id;
  }
  if (primary === "on") {
    if (!row.active) return { error: "Die Kartenprämie muss aktiv sein.", ts: Date.now() };
    await admin.from("settings").update({ primary_reward_id: rewardId, updated_by: session.userId }).eq("id", true);
  }
  await audit(session.userId, id ? "reward.updated" : "reward.created", "reward", rewardId, { ...row, primary: primary === "on" }, ip);
  revalidatePath("/admin/belohnungen");
  return { success: id ? "Prämie gespeichert." : "Prämie angelegt.", ts: Date.now() };
}

/* ---------------- Aktionen ---------------- */

const PromotionSchema = z
  .object({
    id: z.union([uuid, z.literal("")]).optional(),
    title: z.string().trim().min(2, "Titel zu kurz.").max(80),
    description: z.string().trim().max(300).default(""),
    bonus_stamps: z.coerce.number().int().min(1).max(10),
    starts_at: z.string().min(10, "Startdatum fehlt."),
    ends_at: z.string().min(10, "Enddatum fehlt."),
    active: z.string().optional(),
  })
  .refine((d) => d.ends_at.slice(0, 10) >= d.starts_at.slice(0, 10), "Das Ende darf nicht vor dem Start liegen.");

export async function savePromotionAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { session, admin, ip } = await ctx();
  const parsed = PromotionSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, ts: Date.now() };
  const weekdays = fd.getAll("weekdays").map(Number).filter((n) => n >= 0 && n <= 6);
  const { id, active, starts_at, ends_at, ...rest } = parsed.data;
  // Datumseingaben als Tagesbeginn/-ende in Europe/Berlin interpretieren
  const row = {
    ...rest,
    starts_at: berlinToUtc(starts_at.slice(0, 10), "00:00:00").toISOString(),
    ends_at: berlinToUtc(ends_at.slice(0, 10), "23:59:59").toISOString(),
    weekdays: weekdays.length === 0 || weekdays.length === 7 ? null : weekdays,
    active: active === "on",
  };
  const q = id ? admin.from("promotions").update(row).eq("id", id) : admin.from("promotions").insert(row);
  const { error } = await q;
  if (error) return { error: "Speichern fehlgeschlagen.", ts: Date.now() };
  await audit(session.userId, id ? "promotion.updated" : "promotion.created", "promotion", id || null, row, ip);
  revalidatePath("/admin/aktionen");
  return { success: id ? "Aktion gespeichert." : "Aktion angelegt.", ts: Date.now() };
}

export async function deletePromotionAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { session, admin, ip } = await ctx();
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return { error: "Ungültige Anfrage.", ts: Date.now() };
  const { error } = await admin.from("promotions").delete().eq("id", id.data);
  if (error) return { error: "Löschen fehlgeschlagen.", ts: Date.now() };
  await audit(session.userId, "promotion.deleted", "promotion", id.data, {}, ip);
  revalidatePath("/admin/aktionen");
  return { success: "Aktion gelöscht.", ts: Date.now() };
}

/* ---------------- Einstellungen ---------------- */

const SettingsSchema = z.object({
  scan_cooldown_minutes: z.coerce.number().min(0).max(1440),
  max_stamps_per_scan: z.coerce.number().int().min(1).max(20),
  reward_validity_days: z.union([z.literal(""), z.coerce.number().int().min(1).max(3650)]),
  welcome_bonus_stamps: z.coerce.number().int().min(0).max(10),
  referral_bonus_stamps: z.coerce.number().int().min(0).max(10),
  referral_enabled: z.string().optional(),
  birthday_enabled: z.string().optional(),
  birthday_reward_id: z.union([uuid, z.literal("")]),
});

export async function saveSettingsAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { session, admin, ip } = await ctx();
  const parsed = SettingsSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: "Bitte die Eingaben prüfen: " + (parsed.error.issues[0]?.path.join(".") ?? ""), ts: Date.now() };
  const d = parsed.data;
  const row = {
    scan_cooldown_seconds: Math.round(d.scan_cooldown_minutes * 60),
    max_stamps_per_scan: d.max_stamps_per_scan,
    reward_validity_days: d.reward_validity_days === "" ? null : d.reward_validity_days,
    welcome_bonus_stamps: d.welcome_bonus_stamps,
    referral_bonus_stamps: d.referral_bonus_stamps,
    referral_enabled: d.referral_enabled === "on",
    birthday_enabled: d.birthday_enabled === "on",
    birthday_reward_id: d.birthday_reward_id || null,
    updated_by: session.userId,
  };
  const { error } = await admin.from("settings").update(row).eq("id", true);
  if (error) return { error: "Speichern fehlgeschlagen.", ts: Date.now() };
  await audit(session.userId, "settings.updated", "settings", null, row, ip);
  revalidatePath("/admin", "layout");
  return { success: "Einstellungen gespeichert.", ts: Date.now() };
}

/* ---------------- Mitarbeiter ---------------- */

export async function createStaffAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { session, admin, ip } = await ctx();
  const parsed = z
    .object({
      full_name: z.string().trim().min(2, "Name fehlt.").max(120),
      email: z.email("Ungültige E-Mail-Adresse."),
      password: z.string().min(10, "Das Passwort muss mindestens 10 Zeichen haben.").max(72),
      role: z.enum(["staff", "admin"]),
    })
    .safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, ts: Date.now() };
  const d = parsed.data;
  const { data, error } = await admin.auth.admin.createUser({
    email: d.email,
    password: d.password,
    email_confirm: true,
    user_metadata: { full_name: d.full_name, privacy_accepted: true },
  });
  if (error || !data.user) {
    return {
      error: error?.message.toLowerCase().includes("already") ? "Diese E-Mail-Adresse ist bereits registriert – Rolle bitte in der Liste ändern." : "Anlegen fehlgeschlagen.",
      ts: Date.now(),
    };
  }
  const { data: roleRes } = await admin.rpc("admin_set_role", {
    p_admin_id: session.userId,
    p_user_id: data.user.id,
    p_role: d.role,
    p_ip: ip,
  });
  if (!roleRes?.ok) return { error: errorMessage(roleRes?.error), ts: Date.now() };
  await audit(session.userId, "staff.created", "profile", data.user.id, { email: d.email, role: d.role }, ip);
  revalidatePath("/admin/mitarbeiter");
  return { success: `Zugang für ${d.full_name} angelegt.`, ts: Date.now() };
}

export async function setPasswordAction(_p: ActionState, fd: FormData): Promise<ActionState> {
  const { session, admin, ip } = await ctx();
  const parsed = z
    .object({ userId: uuid, password: z.string().min(10, "Mindestens 10 Zeichen.").max(72) })
    .safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message, ts: Date.now() };
  const { data: target } = await admin.from("profiles").select("role").eq("id", parsed.data.userId).maybeSingle();
  if (!target || target.role === "customer") return { error: "Nur für Mitarbeiterkonten.", ts: Date.now() };
  const { error } = await admin.auth.admin.updateUserById(parsed.data.userId, { password: parsed.data.password });
  if (error) return { error: "Passwort konnte nicht gesetzt werden.", ts: Date.now() };
  await audit(session.userId, "staff.password_reset", "profile", parsed.data.userId, {}, ip);
  return { success: "Neues Passwort gesetzt.", ts: Date.now() };
}
