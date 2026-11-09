"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { assertRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { after } from "next/server";
import { notifyWalletUpdate } from "@/lib/wallet/apple";

export interface FormState {
  error?: string;
  success?: string;
}

const ProfileSchema = z.object({
  full_name: z.string().trim().min(2, "Bitte geben Sie Ihren Namen an.").max(120),
  birthday: z
    .string()
    .optional()
    .refine((v) => !v || (/^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(v) <= new Date()), "Ungültiges Geburtsdatum."),
  marketing: z.string().optional(),
});

async function ip() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() ?? null;
}

/** Profil ändern – über den Benutzer-Client (RLS + Spaltenrechte). */
export async function updateProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await assertRole(["customer", "staff", "admin"]);
  const parsed = ProfileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const supabase = await createClient();
  const marketing = parsed.data.marketing === "on";
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.full_name, birthday: parsed.data.birthday || null, marketing_consent: marketing })
    .eq("id", session.userId);
  if (error) return { error: "Speichern fehlgeschlagen." };
  if (marketing !== session.profile.marketing_consent) {
    await createAdminClient().rpc("_audit", {
      p_actor: session.userId,
      p_action: marketing ? "consent.marketing_granted" : "consent.marketing_revoked",
      p_target_type: "profile",
      p_target_id: session.userId,
      p_details: {},
      p_ip: await ip(),
    });
  }
  if (parsed.data.full_name !== session.profile.full_name) after(() => notifyWalletUpdate({ customerId: session.userId }));
  revalidatePath("/profil");
  return { success: "Ihre Angaben wurden gespeichert." };
}

/** DSGVO Art. 17: Konto und alle personenbezogenen Daten löschen. */
export async function deleteAccountAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const session = await assertRole(["customer"]);
  if (String(formData.get("confirm") ?? "").trim().toUpperCase() !== "LÖSCHEN") {
    return { error: "Bitte geben Sie zur Bestätigung LÖSCHEN ein." };
  }
  const admin = createAdminClient();
  // Audit-Eintrag ohne personenbezogene Daten (nur pseudonyme ID)
  await admin.rpc("_audit", {
    p_actor: null,
    p_action: "customer.deleted_self",
    p_target_type: "profile",
    p_target_id: session.userId,
    p_details: {},
    p_ip: null,
  });
  const { error } = await admin.auth.admin.deleteUser(session.userId);
  if (error) return { error: "Löschen fehlgeschlagen. Bitte kontaktieren Sie uns." };
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/?geloescht=1");
}
