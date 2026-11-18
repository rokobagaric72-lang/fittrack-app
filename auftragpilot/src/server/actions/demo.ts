"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import { actionContext } from "@/server/auth/context";
import { audit } from "@/server/audit";
import { demoDataAllowed } from "@/server/env";
import { UserFacingError, runAction } from "@/server/errors";
import { clearDemoData, hasDemoData, loadDemoData } from "@/server/services/demo-data";

export async function loadDemoDataAction(): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("demo.manage");
    if (!demoDataAllowed()) throw new UserFacingError("Demo-Daten sind in dieser Umgebung deaktiviert.");
    if (await hasDemoData(ctx)) throw new UserFacingError("Demo-Daten sind bereits geladen.");
    await loadDemoData(ctx);
    await audit(ctx, "demo.loaded");
    revalidatePath("/", "layout");
    return { ok: true, message: "Demo-Daten wurden geladen. Sie sind überall mit „Demo“ gekennzeichnet." };
  });
}

export async function clearDemoDataAction(): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("demo.manage");
    await clearDemoData(ctx);
    await audit(ctx, "demo.cleared");
    revalidatePath("/", "layout");
    return { ok: true, message: "Alle Demo-Daten wurden entfernt." };
  });
}
