"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { localInputToIso } from "@/lib/dates";
import { nullIfEmpty } from "@/lib/format";
import { actionContext } from "@/server/auth/context";
import { UserFacingError, parseInput, runAction, throwDb } from "@/server/errors";
import { appointmentSchema, callbackSchema, type AppointmentInput } from "@/validation/scheduling";
import { uuidSchema } from "@/validation/common";
import { dispatchWorkspaceEvent } from "@/integrations/n8n/dispatch";

function appointmentRow(data: AppointmentInput, timeZone: string, existingConfirmedAt: string | null) {
  const startsAt = localInputToIso(data.startsAt, timeZone);
  const reminderAt = data.reminderMinutes
    ? new Date(new Date(startsAt).getTime() - Number(data.reminderMinutes) * 60_000).toISOString()
    : null;
  return {
    title: data.title,
    description: nullIfEmpty(data.description),
    location: nullIfEmpty(data.location),
    starts_at: startsAt,
    ends_at: localInputToIso(data.endsAt, timeZone),
    status: data.status,
    // Bestätigung nur, wenn ausdrücklich angegeben – Zeitpunkt bleibt erhalten
    customer_confirmed_at: data.customerConfirmed ? (existingConfirmedAt ?? new Date().toISOString()) : null,
    lead_id: nullIfEmpty(data.leadId),
    assigned_to: nullIfEmpty(data.assignedTo),
    reminder_at: reminderAt,
  };
}

function revalidateScheduling() {
  revalidatePath("/termine");
  revalidatePath("/rueckrufe");
  revalidatePath("/dashboard");
}

export async function saveAppointmentAction(id: string | null, input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("records.write");
    const data = parseInput(appointmentSchema, input);
    if (id) {
      const apptId = parseInput(uuidSchema, id);
      const { data: existing } = await ctx.supabase
        .from("appointments")
        .select("customer_confirmed_at, starts_at, status")
        .eq("workspace_id", ctx.workspace.id)
        .eq("id", apptId)
        .maybeSingle();
      if (!existing) throw new UserFacingError("Termin nicht gefunden.");
      const row = appointmentRow(data, ctx.workspace.timezone, existing.customer_confirmed_at);
      // Verschoben → Erinnerung neu planen
      const moved = row.starts_at !== new Date(existing.starts_at).toISOString();
      const { error } = await ctx.supabase
        .from("appointments")
        .update({ ...row, ...(moved ? { reminder_sent_at: null } : {}) })
        .eq("workspace_id", ctx.workspace.id)
        .eq("id", apptId);
      if (error) throwDb(error);
      if (row.status === "confirmed" && existing.status !== "confirmed") {
        await dispatchWorkspaceEvent(ctx.workspace.id, "appointment.confirmed", { appointment_id: apptId });
      }
    } else {
      const row = appointmentRow(data, ctx.workspace.timezone, null);
      const { data: created, error } = await ctx.supabase
        .from("appointments")
        .insert({ ...row, workspace_id: ctx.workspace.id, created_by: ctx.user.id })
        .select("id")
        .single();
      if (error || !created) throwDb(error);
      // Lead-Status automatisch fortschreiben, wenn Termin bestätigt ist
      if (row.lead_id && row.status === "confirmed") {
        await ctx.supabase
          .from("leads")
          .update({ status: "appointment_scheduled" })
          .eq("workspace_id", ctx.workspace.id)
          .eq("id", row.lead_id)
          .in("status", ["new", "contacted"]);
        await dispatchWorkspaceEvent(ctx.workspace.id, "appointment.confirmed", { appointment_id: created.id });
      }
    }
    revalidateScheduling();
    return { ok: true, message: id ? "Termin gespeichert." : "Termin angelegt." };
  });
}

const statusInput = z.object({
  id: z.uuid(),
  action: z.enum(["confirm", "complete", "cancel", "reopen"]),
});

export async function changeAppointmentStatusAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("records.write");
    const { id, action } = parseInput(statusInput, input);
    const update =
      action === "confirm"
        ? { status: "confirmed", customer_confirmed_at: new Date().toISOString() }
        : action === "complete"
          ? { status: "completed" }
          : action === "cancel"
            ? { status: "cancelled" }
            : { status: "proposed", customer_confirmed_at: null };
    const { data, error } = await ctx.supabase
      .from("appointments")
      .update(update)
      .eq("workspace_id", ctx.workspace.id)
      .eq("id", id)
      .select("id, lead_id")
      .maybeSingle();
    if (error) throwDb(error);
    if (!data) throw new UserFacingError("Termin nicht gefunden.");
    if (action === "confirm") {
      if (data.lead_id) {
        await ctx.supabase.from("leads").update({ status: "appointment_scheduled" })
          .eq("workspace_id", ctx.workspace.id).eq("id", data.lead_id).in("status", ["new", "contacted"]);
      }
      await dispatchWorkspaceEvent(ctx.workspace.id, "appointment.confirmed", { appointment_id: id });
    }
    revalidateScheduling();
    const msg = { confirm: "Kundenbestätigung erfasst – Termin ist gebucht.", complete: "Termin abgeschlossen.", cancel: "Termin abgesagt.", reopen: "Termin wieder als Vorschlag markiert." };
    return { ok: true, message: msg[action] };
  });
}

export async function deleteAppointmentAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("records.write");
    const apptId = parseInput(uuidSchema, id);
    const { error } = await ctx.supabase.from("appointments").delete().eq("workspace_id", ctx.workspace.id).eq("id", apptId);
    if (error) throwDb(error);
    revalidateScheduling();
    return { ok: true, message: "Termin gelöscht." };
  });
}

// -----------------------------------------------------------------------------
// Rückrufe
// -----------------------------------------------------------------------------
export async function saveCallbackAction(id: string | null, input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("records.write");
    const data = parseInput(callbackSchema, input);
    const row = {
      title: data.title,
      contact_name: nullIfEmpty(data.contactName),
      phone: nullIfEmpty(data.phone),
      notes: nullIfEmpty(data.notes),
      due_at: localInputToIso(data.dueAt, ctx.workspace.timezone),
      priority: data.priority,
      lead_id: nullIfEmpty(data.leadId),
      call_id: nullIfEmpty(data.callId),
      assigned_to: nullIfEmpty(data.assignedTo),
    };
    if (id) {
      const cbId = parseInput(uuidSchema, id);
      const { data: updated, error } = await ctx.supabase
        .from("callback_tasks").update(row).eq("workspace_id", ctx.workspace.id).eq("id", cbId).select("id").maybeSingle();
      if (error) throwDb(error);
      if (!updated) throw new UserFacingError("Rückruf nicht gefunden.");
    } else {
      const { data: created, error } = await ctx.supabase
        .from("callback_tasks")
        .insert({ ...row, workspace_id: ctx.workspace.id, created_by: ctx.user.id })
        .select("id")
        .single();
      if (error || !created) throwDb(error);
      if (row.call_id) {
        await ctx.supabase.from("calls").update({ status: "callback_required" })
          .eq("workspace_id", ctx.workspace.id).eq("id", row.call_id).eq("status", "new");
      }
      await dispatchWorkspaceEvent(ctx.workspace.id, "callback.created", { callback_id: created.id, priority: row.priority });
    }
    revalidateScheduling();
    return { ok: true, message: id ? "Rückruf gespeichert." : "Rückruf geplant." };
  });
}

const cbStatusInput = z.object({ id: z.uuid(), status: z.enum(["open", "done", "cancelled"]) });

export async function setCallbackStatusAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("records.write");
    const { id, status } = parseInput(cbStatusInput, input);
    const { data, error } = await ctx.supabase
      .from("callback_tasks")
      .update({ status })
      .eq("workspace_id", ctx.workspace.id)
      .eq("id", id)
      .select("id, lead_id")
      .maybeSingle();
    if (error) throwDb(error);
    if (!data) throw new UserFacingError("Rückruf nicht gefunden.");
    if (status === "done" && data.lead_id) {
      await ctx.supabase.from("leads").update({ status: "contacted" })
        .eq("workspace_id", ctx.workspace.id).eq("id", data.lead_id).eq("status", "new");
    }
    revalidateScheduling();
    return { ok: true, message: status === "done" ? "Rückruf erledigt." : status === "open" ? "Rückruf wieder geöffnet." : "Rückruf verworfen." };
  });
}

export async function deleteCallbackAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("records.write");
    const cbId = parseInput(uuidSchema, id);
    const { error } = await ctx.supabase.from("callback_tasks").delete().eq("workspace_id", ctx.workspace.id).eq("id", cbId);
    if (error) throwDb(error);
    revalidateScheduling();
    return { ok: true, message: "Rückruf gelöscht." };
  });
}
