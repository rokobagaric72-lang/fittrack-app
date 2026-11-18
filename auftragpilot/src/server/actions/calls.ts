"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { CALL_STATUSES } from "@/config/labels";
import type { ActionResult } from "@/lib/action-result";
import { localInputToIso } from "@/lib/dates";
import { nullIfEmpty } from "@/lib/format";
import { actionContext, type WorkspaceContext } from "@/server/auth/context";
import { audit } from "@/server/audit";
import { UserFacingError, parseInput, runAction, throwDb } from "@/server/errors";
import { callSchema, type CallInput } from "@/validation/calls";
import { optionalUuid, uuidSchema } from "@/validation/common";
import { extractAndStoreForCall, leadFromExtraction } from "@/server/services/extraction";
import type { ExtractionResult } from "@/integrations/llm/schema";

function toRow(data: CallInput, tz: string) {
  return {
    caller_name: nullIfEmpty(data.callerName),
    caller_phone: nullIfEmpty(data.callerPhone),
    started_at: localInputToIso(data.startedAt, tz),
    duration_seconds: Math.min(Number.parseInt(data.durationMinutes || "0", 10) * 60, 86400),
    direction: data.direction,
    outcome: data.outcome,
    status: data.status,
    summary: nullIfEmpty(data.summary),
    transcript: data.transcriptConsent ? nullIfEmpty(data.transcript) : null,
    transcript_consent: data.transcriptConsent && nullIfEmpty(data.transcript) !== null,
    lead_id: nullIfEmpty(data.leadId),
  };
}

async function ensureTranscriptsAllowed(ctx: WorkspaceContext, data: CallInput) {
  if (!nullIfEmpty(data.transcript)) return;
  const { data: s } = await ctx.supabase
    .from("assistant_settings")
    .select("record_transcripts")
    .eq("workspace_id", ctx.workspace.id)
    .single();
  if (!s?.record_transcripts) {
    throw new UserFacingError(
      "Transkripte sind für diesen Betrieb deaktiviert (Datenminimierung). Aktivierung unter KI-Telefonassistent → Datenschutz.",
      { transcript: ["Transkripte sind deaktiviert."] },
    );
  }
}

export async function createCallAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const result = await runAction<{ id: string }>(async () => {
    const ctx = await actionContext("records.write");
    const data = parseInput(callSchema, input);
    await ensureTranscriptsAllowed(ctx, data);
    const { data: row, error } = await ctx.supabase
      .from("calls")
      .insert({ ...toRow(data, ctx.workspace.timezone), workspace_id: ctx.workspace.id, source: "manual", created_by: ctx.user.id })
      .select("id")
      .single();
    if (error || !row) throwDb(error);
    revalidatePath("/anrufe");
    return { ok: true, data: { id: row.id } };
  });
  if (result.ok && result.data) redirect(`/anrufe/${result.data.id}`);
  return result;
}

export async function updateCallAction(id: string, input: unknown): Promise<ActionResult> {
  const result = await runAction(async () => {
    const ctx = await actionContext("records.write");
    const callId = parseInput(uuidSchema, id);
    const data = parseInput(callSchema, input);
    await ensureTranscriptsAllowed(ctx, data);
    const { data: row, error } = await ctx.supabase
      .from("calls")
      .update(toRow(data, ctx.workspace.timezone))
      .eq("workspace_id", ctx.workspace.id)
      .eq("id", callId)
      .select("id")
      .maybeSingle();
    if (error) throwDb(error);
    if (!row) throw new UserFacingError("Anruf nicht gefunden.");
    return { ok: true };
  });
  if (result.ok) redirect(`/anrufe/${id}`);
  return result;
}

const statusInput = z.object({ id: z.uuid(), status: z.enum(CALL_STATUSES) });

export async function updateCallStatusAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("records.write");
    const { id, status } = parseInput(statusInput, input);
    const { error } = await ctx.supabase.from("calls").update({ status }).eq("workspace_id", ctx.workspace.id).eq("id", id);
    if (error) throwDb(error);
    revalidatePath(`/anrufe/${id}`);
    revalidatePath("/anrufe");
    return { ok: true };
  });
}

const linkInput = z.object({ callId: z.uuid(), leadId: optionalUuid });

export async function linkCallToLeadAction(input: unknown): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("records.write");
    const { callId, leadId } = parseInput(linkInput, input);
    const { error } = await ctx.supabase
      .from("calls")
      .update({ lead_id: leadId || null })
      .eq("workspace_id", ctx.workspace.id)
      .eq("id", callId);
    if (error) throwDb(error);
    revalidatePath(`/anrufe/${callId}`);
    return { ok: true, message: leadId ? "Anruf mit Lead verknüpft." : "Verknüpfung entfernt." };
  });
}

/** Legt aus einem Anruf einen Lead an (ohne KI: übernimmt nur vorhandene Angaben). */
export async function createLeadFromCallAction(callId: string): Promise<ActionResult<{ leadId: string }>> {
  const result = await runAction<{ leadId: string }>(async () => {
    const ctx = await actionContext("records.write");
    const id = parseInput(uuidSchema, callId);
    const { data: call } = await ctx.supabase
      .from("calls")
      .select("id, caller_name, caller_phone, summary, lead_id, source")
      .eq("workspace_id", ctx.workspace.id)
      .eq("id", id)
      .maybeSingle();
    if (!call) throw new UserFacingError("Anruf nicht gefunden.");
    if (call.lead_id) throw new UserFacingError("Der Anruf ist bereits mit einem Lead verknüpft.");
    const { data: lead, error } = await ctx.supabase
      .from("leads")
      .insert({
        workspace_id: ctx.workspace.id,
        name: call.caller_name || call.caller_phone || "Unbekannter Anrufer",
        phone: call.caller_phone,
        problem_description: call.summary,
        source: "phone",
        created_by: ctx.user.id,
        needs_review: !call.caller_name,
        uncertain_fields: call.caller_name ? [] : ["name"],
      })
      .select("id")
      .single();
    if (error || !lead) throwDb(error);
    const { error: linkErr } = await ctx.supabase.from("calls").update({ lead_id: lead.id, status: "processed" }).eq("id", id);
    if (linkErr) throwDb(linkErr);
    return { ok: true, data: { leadId: lead.id } };
  });
  if (result.ok && result.data) redirect(`/leads/${result.data.leadId}`);
  return result;
}

export async function deleteCallAction(callId: string): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("calls.delete");
    const id = parseInput(uuidSchema, callId);
    const { data, error } = await ctx.supabase
      .from("calls")
      .delete()
      .eq("workspace_id", ctx.workspace.id)
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) throwDb(error);
    if (!data) throw new UserFacingError("Anruf nicht gefunden oder keine Berechtigung.");
    await audit(ctx, "call.deleted", "call", id);
    revalidatePath("/anrufe");
    return { ok: true, message: "Anruf gelöscht." };
  });
}

// -----------------------------------------------------------------------------
// KI-Extraktion
// -----------------------------------------------------------------------------

export async function runCallExtractionAction(callId: string): Promise<ActionResult> {
  return runAction(async () => {
    const ctx = await actionContext("records.write");
    const id = parseInput(uuidSchema, callId);
    const { data: call } = await ctx.supabase
      .from("calls")
      .select("id, summary, transcript, caller_phone")
      .eq("workspace_id", ctx.workspace.id)
      .eq("id", id)
      .maybeSingle();
    if (!call) throw new UserFacingError("Anruf nicht gefunden.");
    const result = await extractAndStoreForCall(ctx.supabase, ctx.workspace.id, call);
    if (!result) throw new UserFacingError("Keine Zusammenfassung vorhanden, aus der Angaben extrahiert werden könnten.");
    revalidatePath(`/anrufe/${id}`);
    return {
      ok: true,
      message: result.requires_human_review
        ? "Angaben extrahiert – bitte prüfen (unsichere Angaben oder möglicher Notfall)."
        : "Angaben extrahiert.",
    };
  });
}

export async function createLeadFromExtractionAction(callId: string): Promise<ActionResult<{ leadId: string }>> {
  const result = await runAction<{ leadId: string }>(async () => {
    const ctx = await actionContext("records.write");
    const id = parseInput(uuidSchema, callId);
    const { data: call } = await ctx.supabase
      .from("calls")
      .select("id, caller_name, caller_phone, lead_id, ai_extraction")
      .eq("workspace_id", ctx.workspace.id)
      .eq("id", id)
      .maybeSingle();
    if (!call) throw new UserFacingError("Anruf nicht gefunden.");
    if (call.lead_id) throw new UserFacingError("Der Anruf ist bereits mit einem Lead verknüpft.");
    if (!call.ai_extraction) throw new UserFacingError("Bitte zuerst Angaben extrahieren.");
    const fields = leadFromExtraction(call.ai_extraction as unknown as ExtractionResult, {
      name: call.caller_name,
      phone: call.caller_phone,
    });
    const { data: lead, error } = await ctx.supabase
      .from("leads")
      .insert({ ...fields, workspace_id: ctx.workspace.id, source: "phone", created_by: ctx.user.id })
      .select("id")
      .single();
    if (error || !lead) throwDb(error);
    await ctx.supabase.from("calls").update({ lead_id: lead.id, status: "processed" }).eq("id", id);
    return { ok: true, data: { leadId: lead.id } };
  });
  if (result.ok && result.data) redirect(`/leads/${result.data.leadId}`);
  return result;
}
