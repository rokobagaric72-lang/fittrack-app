import { extractWithRules } from "./rules";
import { extractionSchema, type Extraction, type ExtractionInput, type ExtractionResult } from "./schema";

const COMMITMENT = /\b(zugesagt|verbindlich|garantier|fest gebucht|termin (ist )?bestätigt|auftrag (ist )?erteilt|wir kommen (heute|morgen|sofort))/i;

function digits(s: string) {
  return s.replace(/\D/g, "").replace(/^(0049|49)/, "0");
}

/**
 * Deterministische Sicherheits-Nachbearbeitung für JEDES Extraktionsergebnis:
 * 1. JSON-Schema-Validierung (ungültig → regelbasierter Fallback)
 * 2. Halluzinationsprüfung: Name/Telefon/E-Mail müssen im Quelltext vorkommen
 * 3. Notfälle und kritische Angaben erzwingen menschliche Prüfung
 * 4. Verbindliche Zusagen in Zusammenfassungen werden markiert
 */
export function finalizeExtraction(
  raw: unknown,
  input: ExtractionInput,
  meta: { provider: "rules" | "anthropic"; model: string | null; notes: string[] },
): ExtractionResult {
  const notes = [...meta.notes];
  let provider = meta.provider;
  let model = meta.model;
  const parsed = extractionSchema.safeParse(raw);
  let data: Extraction;
  if (parsed.success) {
    data = parsed.data;
  } else {
    notes.push("Ergebnis entsprach nicht dem Schema – regelbasierte Auswertung verwendet.");
    data = extractWithRules(input);
    provider = "rules";
    model = null;
  }

  const source = input.text.toLowerCase();
  const sourceDigits = digits(`${input.text} ${input.knownPhone ?? ""}`);
  const uncertain = new Set(data.uncertain_fields);

  if (data.phone && !sourceDigits.includes(digits(data.phone))) {
    uncertain.add("phone");
    notes.push("Telefonnummer nicht wörtlich im Text gefunden.");
  }
  if (data.caller_name) {
    const parts = data.caller_name.toLowerCase().split(/\s+/).filter((p) => p.length > 2 && !["herr", "frau"].includes(p));
    if (parts.length && !parts.some((p) => source.includes(p))) {
      uncertain.add("name");
      notes.push("Name nicht wörtlich im Text gefunden.");
    }
  }
  if (data.email && !source.includes(data.email.toLowerCase())) {
    uncertain.add("email");
  }

  let review = data.requires_human_review || data.urgency === "emergency" || data.emergency_indicators.length > 0;
  if (COMMITMENT.test(data.summary_de)) {
    review = true;
    notes.push("Zusammenfassung enthält mögliche Zusage – vor Weitergabe prüfen. Keine automatische Auftragszusage.");
  }
  if (uncertain.size > 0) review = true;

  return {
    ...data,
    uncertain_fields: [...uncertain],
    requires_human_review: review,
    provider,
    model,
    extracted_at: new Date().toISOString(),
    notes,
  };
}
