"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { formatDate } from "@/lib/dates";
import { formatEuroCents, nullIfEmpty, parseEuroToCents } from "@/lib/format";
import { actionContext } from "@/server/auth/context";
import { audit } from "@/server/audit";
import { UserFacingError, parseInput, runAction, throwDb } from "@/server/errors";
import { offerSchema } from "@/validation/offers";
import { uuidSchema } from "@/validation/common";

function revalidateOffers() {
  revalidatePath("/angebote");
  revalidatePath("/dashboard");
}

export async function saveOfferAction(id: string | null, input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("records.write");
    const data = parseInput(offerSchema, input);
    const row = {
      customer_name: data.customerName,
      title: data.title,
      amount_cents: parseEuroToCents(data.amount)!,
      offer_date: data.offerDate,
      follow_up_date: nullIfEmpty(data.followUpDate),
      status: data.status,
      notes: nullIfEmpty(data.notes),
      lead_id: nullIfEmpty(data.leadId),
    };
    if (id) {
      const offerId = parseInput(uuidSchema, id);
      const { data: updated, error } = await ctx.supabase
        .from("offers").update(row).eq("workspace_id", ctx.workspace.id).eq("id", offerId).select("id").maybeSingle();
      if (error) throwDb(error);
      if (!updated) throw new UserFacingError("Angebot nicht gefunden.");
    } else {
      const { error } = await ctx.supabase
        .from("offers").insert({ ...row, workspace_id: ctx.workspace.id, created_by: ctx.user.id });
      if (error) throwDb(error);
      if (row.lead_id) {
        await ctx.supabase.from("leads").update({ status: "offer_created" })
          .eq("workspace_id", ctx.workspace.id).eq("id", row.lead_id).in("status", ["new", "contacted", "appointment_scheduled"]);
      }
    }
    revalidateOffers();
    return { ok: true, message: id ? "Angebot gespeichert." : "Angebot erfasst." };
  });
}

const statusInput = z.object({ id: z.uuid(), status: z.enum(["open", "followed_up", "accepted", "declined"]) });

export async function setOfferStatusAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("records.write");
    const { id, status } = parseInput(statusInput, input);
    const update: { status: typeof status; last_followed_up_at?: string } = { status };
    if (status === "followed_up") update.last_followed_up_at = new Date().toISOString();
    const { data, error } = await ctx.supabase
      .from("offers").update(update).eq("workspace_id", ctx.workspace.id).eq("id", id).select("lead_id").maybeSingle();
    if (error) throwDb(error);
    if (!data) throw new UserFacingError("Angebot nicht gefunden.");
    if (data.lead_id && (status === "accepted" || status === "declined")) {
      await ctx.supabase.from("leads").update({ status: status === "accepted" ? "won" : "lost" })
        .eq("workspace_id", ctx.workspace.id).eq("id", data.lead_id).not("status", "in", "(won,lost)");
    }
    revalidateOffers();
    const msg = { open: "Wieder offen.", followed_up: "Als nachgefasst markiert.", accepted: "Angebot angenommen – Lead gewonnen.", declined: "Angebot abgelehnt." };
    return { ok: true, message: msg[status] };
  });
}

/**
 * Erstellt einen Nachfass-ENTWURF. Es wird nichts versendet – der Entwurf kann
 * geprüft, kopiert oder im eigenen E-Mail-Programm geöffnet werden.
 */
export async function createFollowUpDraftAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("records.write");
    const offerId = parseInput(uuidSchema, id);
    const [{ data: offer }, { data: ws }] = await Promise.all([
      ctx.supabase.from("offers").select("*").eq("workspace_id", ctx.workspace.id).eq("id", offerId).maybeSingle(),
      ctx.supabase.from("workspaces").select("name, contact_name, phone, email").eq("id", ctx.workspace.id).single(),
    ]);
    if (!offer || !ws) throw new UserFacingError("Angebot nicht gefunden.");
    const draft = [
      `Betreff: Ihr Angebot „${offer.title}“ vom ${formatDate(offer.offer_date + "T12:00:00Z", ctx.workspace.timezone)}`,
      "",
      `Guten Tag ${offer.customer_name},`,
      "",
      `vor einiger Zeit haben wir Ihnen unser Angebot „${offer.title}“ über ${formatEuroCents(Number(offer.amount_cents))} zugesandt.`,
      "Wir möchten uns erkundigen, ob Sie noch Fragen dazu haben oder ob wir etwas anpassen sollen.",
      "Gerne besprechen wir die nächsten Schritte persönlich.",
      "",
      "Mit freundlichen Grüßen",
      ws.contact_name ?? "",
      ws.name,
      [ws.phone, ws.email].filter(Boolean).join(" · "),
    ].join("\n");
    const { error } = await ctx.supabase.from("offers").update({ follow_up_draft: draft }).eq("id", offerId);
    if (error) throwDb(error);
    revalidateOffers();
    return { ok: true, message: "Entwurf erstellt – bitte prüfen. Es wurde nichts versendet." };
  });
}

export async function deleteOfferAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("offers.delete");
    const offerId = parseInput(uuidSchema, id);
    const { data, error } = await ctx.supabase
      .from("offers").delete().eq("workspace_id", ctx.workspace.id).eq("id", offerId).select("id").maybeSingle();
    if (error) throwDb(error);
    if (!data) throw new UserFacingError("Angebot nicht gefunden oder keine Berechtigung.");
    await audit(ctx, "offer.deleted", "offer", offerId);
    revalidateOffers();
    return { ok: true, message: "Angebot gelöscht." };
  });
}
