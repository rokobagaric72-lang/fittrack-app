import "server-only";
import { serverEnv } from "@/server/env";
import { logger } from "@/server/logger";
import { createAnthropicExtractor } from "./anthropic";
import { extractWithRules, rulesExtractor } from "./rules";
import { finalizeExtraction } from "./safety";
import type { CallExtractor, ExtractionInput, ExtractionResult } from "./schema";

export const DEFAULT_ANTHROPIC_MODEL = "claude-opus-5-5";

export type LlmStatus = { provider: "rules" | "anthropic"; configured: boolean; model: string | null; label: string };

export function llmStatus(): LlmStatus {
  const env = serverEnv();
  if (env.LLM_PROVIDER === "anthropic" && env.ANTHROPIC_API_KEY) {
    const model = env.ANTHROPIC_MODEL ?? DEFAULT_ANTHROPIC_MODEL;
    return { provider: "anthropic", configured: true, model, label: `Claude (${model})` };
  }
  return { provider: "rules", configured: false, model: null, label: "Regelbasiert (kein LLM verbunden)" };
}

export function getExtractor(): CallExtractor {
  const env = serverEnv();
  if (env.LLM_PROVIDER === "anthropic" && env.ANTHROPIC_API_KEY) {
    return createAnthropicExtractor(env.ANTHROPIC_API_KEY, env.ANTHROPIC_MODEL ?? DEFAULT_ANTHROPIC_MODEL);
  }
  return rulesExtractor;
}

/**
 * Führt die Extraktion aus. Bei LLM-Fehlern (Netz, Refusal, ungültiges JSON)
 * wird automatisch auf die regelbasierte Extraktion zurückgefallen.
 */
export async function extractCallInfo(input: ExtractionInput, extractor = getExtractor()): Promise<ExtractionResult> {
  const notes: string[] = [];
  let raw: unknown;
  let provider = extractor.id;
  let model = extractor.model;
  try {
    raw = await extractor.extract(input);
  } catch (error) {
    logger.warn("llm_extraction_failed", { provider: extractor.id, reason: error instanceof Error ? error.message : "unknown" });
    notes.push("KI-Extraktion fehlgeschlagen – regelbasierte Auswertung verwendet.");
    raw = extractWithRules(input);
    provider = "rules";
    model = null;
  }
  return finalizeExtraction(raw, input, { provider, model, notes });
}

export type { ExtractionResult } from "./schema";
