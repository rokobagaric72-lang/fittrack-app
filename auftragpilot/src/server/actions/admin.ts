"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requirePlatformAdmin } from "@/server/admin/guard";
import { UserFacingError, parseInput, runAction, throwDb } from "@/server/errors";

const userInput = z.object({ userId: z.uuid(), value: z.boolean() });

async function adminAudit(actorId: string, action: string, entityId: string, metadata: Record<string, boolean>) {
  await createSupabaseAdminClient().from("audit_logs").insert({ actor_id: actorId, action, entity_type: "profile", entity_id: entityId, metadata });
}

export async function setUserBlockedAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const session = await requirePlatformAdmin();
    const { userId, value } = parseInput(userInput, input);
    if (userId === session.user.id) throw new UserFacingError("Sie können sich nicht selbst sperren.");
    const { error } = await createSupabaseAdminClient().auth.admin.updateUserById(userId, { ban_duration: value ? "876000h" : "none" });
    if (error) throw new UserFacingError("Nutzerstatus konnte nicht geändert werden.");
    await adminAudit(session.user.id, value ? "admin.user_blocked" : "admin.user_unblocked", userId, {});
    revalidatePath("/admin/benutzer");
    return { ok: true, message: value ? "Nutzer gesperrt." : "Sperre aufgehoben." };
  });
}

export async function setPlatformAdminAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const session = await requirePlatformAdmin();
    const { userId, value } = parseInput(userInput, input);
    if (userId === session.user.id && !value) throw new UserFacingError("Sie können sich die Admin-Rechte nicht selbst entziehen.");
    const { error } = await createSupabaseAdminClient().from("profiles").update({ is_platform_admin: value }).eq("id", userId);
    if (error) throwDb(error);
    await adminAudit(session.user.id, "admin.platform_admin_changed", userId, { is_platform_admin: value });
    revalidatePath("/admin/benutzer");
    return { ok: true, message: value ? "Admin-Recht erteilt." : "Admin-Recht entzogen." };
  });
}
