import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/types/database";
import { extractCallInfo, type ExtractionResult } from "@/integrations/llm";

type Client = SupabaseClient<Database>;

export async function emergencyKeywords(sb: Client, workspaceId: string): Promise<string[]> {
  const { data } = await sb.from("assistant_settings").select("emergency_keywords").eq("workspace_id", workspaceId).maybeSingle();
  return data?.emergency_keywords ?? [];
}

/** Extrahiert strukturierte Daten aus einem Anruf und speichert sie am Anruf (inkl. Prüfkennzeichen). */
export async function extractAndStoreForCall(
  sb: Client,
  workspaceId: string,
  call: { id: string; summary: string | null; transcript: string | null; caller_phone: string | null },
): Promise<ExtractionResult | null> {
  const text = [call.summary, call.transcript].filter(Boolean).join("\n\n").slice(0, 20_000);
  if (!text.trim()) return null;
  const result = await extractCallInfo({
    text,
    knownPhone: call.caller_phone,
    emergencyKeywords: await emergencyKeywords(sb, workspaceId),
  });
  const { error } = await sb
    .from("calls")
    .update({ ai_extraction: result as unknown as Json, needs_review: result.requires_human_review })
    .eq("workspace_id", workspaceId)
    .eq("id", call.id);
  if (error) throw error;
  return result;
}

/** Baut aus einer Extraktion die Lead-Felder; unsichere Angaben werden markiert. */
export function leadFromExtraction(ex: ExtractionResult, fallback: { name: string | null; phone: string | null }) {
  const name = ex.caller_name ?? fallback.name;
  const uncertain = new Set<string>(ex.uncertain_fields);
  if (!name) uncertain.add("name");
  return {
    name: name ?? "Unbekannter Anrufer",
    phone: ex.phone ?? fallback.phone,
    email: ex.email,
    street: ex.street,
    postal_code: ex.postal_code && /^\d{4,5}$/.test(ex.postal_code) ? ex.postal_code : null,
    city: ex.city,
    trade: ex.trade,
    urgency: ex.urgency,
    problem_description: ex.problem ?? ex.summary_de,
    needs_review: ex.requires_human_review || uncertain.size > 0,
    uncertain_fields: [...uncertain],
  };
}
