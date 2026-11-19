"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { actionContext } from "@/server/auth/context";
import { parseInput, runAction, throwDb } from "@/server/errors";

const idInput = z.object({ id: z.uuid() });

export async function markNotificationReadAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext();
    const { id } = parseInput(idInput, input);
    const { error } = await ctx.supabase.from("notifications").update({ read_at: new Date().toISOString() })
      .eq("id", id).eq("user_id", ctx.user.id);
    if (error) throwDb(error);
    revalidatePath("/", "layout");
    return { ok: true };
  });
}

export async function markAllNotificationsReadAction(): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext();
    const { error } = await ctx.supabase.from("notifications").update({ read_at: new Date().toISOString() })
      .eq("workspace_id", ctx.workspace.id).eq("user_id", ctx.user.id).is("read_at", null);
    if (error) throwDb(error);
    revalidatePath("/", "layout");
    return { ok: true, message: "Alle als gelesen markiert." };
  });
}

export async function deleteReadNotificationsAction(): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext();
    const { error } = await ctx.supabase.from("notifications").delete()
      .eq("workspace_id", ctx.workspace.id).eq("user_id", ctx.user.id).not("read_at", "is", null);
    if (error) throwDb(error);
    revalidatePath("/benachrichtigungen");
    return { ok: true, message: "Gelesene Benachrichtigungen gelöscht." };
  });
}
