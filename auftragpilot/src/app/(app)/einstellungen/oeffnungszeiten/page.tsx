import type { Metadata } from "next";
import { OpeningHoursForm } from "@/components/settings/forms";
import { WEEKDAYS, type OpeningHoursInput } from "@/validation/settings";
import { requireWorkspace } from "@/server/auth/context";
import { can } from "@/server/auth/permissions";

export const metadata: Metadata = { title: "Öffnungszeiten" };

export default async function OpeningHoursPage() {
  const ctx = await requireWorkspace();
  const { data: w } = await ctx.supabase.from("workspaces").select("opening_hours").eq("id", ctx.workspace.id).single();
  const stored = (w?.opening_hours ?? {}) as Record<string, { open: string; close: string }[] | undefined>;
  const hasAny = Object.keys(stored).length > 0;
  const defaults = Object.fromEntries(
    WEEKDAYS.map((d) => {
      const slot = stored[d]?.[0];
      const workday = !["sat", "sun"].includes(d);
      return [d, slot ? { open: true, from: slot.open, to: slot.close } : { open: !hasAny && workday, from: "07:30", to: "17:00" }];
    }),
  ) as OpeningHoursInput;
  return <OpeningHoursForm defaults={defaults} canEdit={can(ctx.role, "workspace.update")} />;
}
