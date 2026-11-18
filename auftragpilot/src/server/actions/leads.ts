"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionResult } from "@/lib/action-result";
import { nullIfEmpty } from "@/lib/format";
import { actionContext } from "@/server/auth/context";
import { audit } from "@/server/audit";
import { UserFacingError, parseInput, runAction, throwDb } from "@/server/errors";
import { leadNoteSchema, leadSchema, leadStatusSchema, type LeadInput } from "@/validation/leads";
import { uuidSchema } from "@/validation/common";
import { dispatchWorkspaceEvent } from "@/integrations/n8n/dispatch";

function toRow(data: LeadInput) {
  return {
    name: data.name,
    phone: nullIfEmpty(data.phone),
    email: nullIfEmpty(data.email)?.toLowerCase() ?? null,
    street: nullIfEmpty(data.street),
    postal_code: nullIfEmpty(data.postalCode),
    city: nullIfEmpty(data.city),
    trade: data.trade,
    problem_description: nullIfEmpty(data.problemDescription),
    urgency: data.urgency,
    source: data.source,
    status: data.status,
    assigned_to: nullIfEmpty(data.assignedTo),
  };
}

export async function createLeadAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const result = await runAction<{ id: string }>(async () => {
    const ctx = await actionContext("records.write");
    const data = parseInput(leadSchema, input);
    const { data: row, error } = await ctx.supabase
      .from("leads")
      .insert({ ...toRow(data), workspace_id: ctx.workspace.id, created_by: ctx.user.id })
      .select("id, name, urgency, source, status")
      .single();
    if (error || !row) throwDb(error);
    await dispatchWorkspaceEvent(ctx.workspace.id, "lead.created", { lead_id: row.id, urgency: row.urgency, source: row.source });
    revalidatePath("/leads");
    return { ok: true, data: { id: row.id } };
  });
  if (result.ok && result.data) redirect(`/leads/${result.data.id}?neu=1`);
  return result;
}

export async function updateLeadAction(id: string, input: unknown): Promise<ActionResult> {
  const result = await runAction(async () => {
    const ctx = await actionContext("records.write");
    const leadId = parseInput(uuidSchema, id);
    const data = parseInput(leadSchema, input);
    const { data: row, error } = await ctx.supabase
      .from("leads")
      .update({ ...toRow(data), needs_review: false, uncertain_fields: [] })
      .eq("workspace_id", ctx.workspace.id)
      .eq("id", leadId)
      .select("id")
      .maybeSingle();
    if (error) throwDb(error);
    if (!row) throw new UserFacingError("Lead nicht gefunden.");
    revalidatePath(`/leads/${leadId}`);
    return { ok: true };
  });
  if (result.ok) redirect(`/leads/${id}`);
  return result;
}

export async function updateLeadStatusAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("records.write");
    const { id, status } = parseInput(leadStatusSchema, input);
    const { data, error } = await ctx.supabase
      .from("leads")
      .update({ status })
      .eq("workspace_id", ctx.workspace.id)
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) throwDb(error);
    if (!data) throw new UserFacingError("Lead nicht gefunden.");
    await dispatchWorkspaceEvent(ctx.workspace.id, "lead.status_changed", { lead_id: id, status });
    revalidatePath("/leads");
    revalidatePath(`/leads/${id}`);
    return { ok: true };
  });
}

export async function markLeadReviewedAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("records.write");
    const leadId = parseInput(uuidSchema, id);
    const { error } = await ctx.supabase
      .from("leads")
      .update({ needs_review: false, uncertain_fields: [] })
      .eq("workspace_id", ctx.workspace.id)
      .eq("id", leadId);
    if (error) throwDb(error);
    revalidatePath(`/leads/${leadId}`);
    return { ok: true, message: "Als geprüft markiert." };
  });
}

export async function deleteLeadAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("leads.delete");
    const leadId = parseInput(uuidSchema, id);
    const { data, error } = await ctx.supabase
      .from("leads")
      .delete()
      .eq("workspace_id", ctx.workspace.id)
      .eq("id", leadId)
      .select("id")
      .maybeSingle();
    if (error) throwDb(error);
    if (!data) throw new UserFacingError("Lead nicht gefunden oder keine Berechtigung.");
    await audit(ctx, "lead.deleted", "lead", leadId);
    revalidatePath("/leads");
    return { ok: true, message: "Lead gelöscht." };
  });
}

export async function addLeadNoteAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("records.write");
    const data = parseInput(leadNoteSchema, input);
    const { error } = await ctx.supabase.from("activities").insert({
      workspace_id: ctx.workspace.id,
      lead_id: data.leadId,
      entity_type: "lead",
      entity_id: data.leadId,
      type: "note",
      message: data.message,
      actor_id: ctx.user.id,
    });
    if (error) throwDb(error);
    revalidatePath(`/leads/${data.leadId}`);
    return { ok: true, message: "Notiz gespeichert." };
  });
}
