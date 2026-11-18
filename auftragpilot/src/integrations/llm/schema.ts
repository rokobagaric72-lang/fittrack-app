import { z } from "zod";

/**
 * Strukturiertes Extraktionsergebnis aus einer Anrufzusammenfassung.
 * Dasselbe Schema wird (1) dem LLM als JSON-Schema vorgegeben und
 * (2) auf JEDES Ergebnis serverseitig erneut angewendet.
 */
export const EXTRACTABLE_FIELDS = ["name", "phone", "email", "address", "problem", "urgency", "trade"] as const;

export const extractionSchema = z.object({
  caller_name: z.string().max(160).nullable(),
  phone: z.string().max(40).nullable(),
  email: z.string().max(254).nullable(),
  street: z.string().max(160).nullable(),
  postal_code: z.string().max(10).nullable(),
  city: z.string().max(120).nullable(),
  problem: z.string().max(2000).nullable(),
  trade: z.enum(["sanitaer", "heizung", "klima", "sonstiges"]),
  urgency: z.enum(["low", "normal", "high", "emergency"]),
  summary_de: z.string().max(1500),
  uncertain_fields: z.array(z.enum(EXTRACTABLE_FIELDS)).max(7),
  emergency_indicators: z.array(z.string().max(80)).max(10),
  requires_human_review: z.boolean(),
});

export type Extraction = z.infer<typeof extractionSchema>;

export type ExtractionResult = Extraction & {
  provider: "rules" | "anthropic";
  model: string | null;
  extracted_at: string;
  notes: string[];
};

export type ExtractionInput = {
  text: string;
  /** Telefonnummer aus Metadaten (z. B. Caller-ID), falls vorhanden */
  knownPhone?: string | null;
  emergencyKeywords: string[];
};

export interface CallExtractor {
  readonly id: "rules" | "anthropic";
  readonly model: string | null;
  extract(input: ExtractionInput): Promise<Extraction>;
}
