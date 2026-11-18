import type { CallExtractor, Extraction, ExtractionInput } from "./schema";

/**
 * Regelbasierter Extraktor – funktioniert ohne LLM-API-Key, deterministisch und
 * offline. Erkennt nur explizit genannte Angaben; alles andere bleibt null.
 */
const DEFAULT_EMERGENCY = ["rohrbruch", "wasserschaden", "gasgeruch", "riecht nach gas", "überschwemm", "wasser läuft", "läuft aus", "keller steht unter wasser"];
const HIGH = ["dringend", "sofort", "heute noch", "so schnell wie möglich", "kein warmwasser", "kein warmes wasser", "heizung ausgefallen", "heizung ist ausgefallen", "heizung defekt", "heizung geht nicht", "kalt in der wohnung", "verstopft"];
const LOW = ["beratung", "keine eile", "irgendwann", "nächsten monat", "kostenvoranschlag", "angebot für", "informieren"];

const TRADE_KEYWORDS: Record<"heizung" | "sanitaer" | "klima", string[]> = {
  heizung: ["heizung", "therme", "heizkörper", "warmwasser", "warmes wasser", "boiler", "brenner", "wärmepumpe", "fußbodenheizung", "kessel"],
  sanitaer: ["wasserhahn", "rohr", "abfluss", "wc", "toilette", "spülkasten", "dusche", "badewanne", "waschbecken", "bad", "leitung", "verstopf", "tropf"],
  klima: ["klima", "lüftung", "split", "kühl", "klimaanlage"],
};

function findPhone(text: string): string | null {
  const m = text.match(/(?:\+49|0049|\b0)[\s\-/]?\(?\d{2,5}\)?[\s\-/]?\d[\d\s\-/]{3,12}\d/);
  return m ? m[0].replace(/\s{2,}/g, " ").trim() : null;
}

function findEmail(text: string): string | null {
  const m = text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  return m ? m[0].toLowerCase() : null;
}

function findName(text: string): { name: string | null; certain: boolean } {
  const patterns: [RegExp, boolean][] = [
    [/(?:mein name ist|ich heiße|ich bin|hier spricht|hier ist)\s+((?:herr|frau)\s+)?([A-ZÄÖÜ][a-zäöüß-]+(?:\s+[A-ZÄÖÜ][a-zäöüß-]+){0,2})/i, true],
    [/name:\s*([A-ZÄÖÜ][a-zäöüß-]+(?:\s+[A-ZÄÖÜ][a-zäöüß-]+){0,2})/i, true],
    [/\b(herr|frau)\s+([A-ZÄÖÜ][a-zäöüß-]+)/, false],
  ];
  for (const [re, certain] of patterns) {
    const m = text.match(re);
    if (m) {
      const parts = m.slice(1).filter(Boolean).map((s) => s.trim());
      const name = parts.join(" ").replace(/\b(herr|frau)\b/i, (s) => s[0].toUpperCase() + s.slice(1).toLowerCase());
      const STOP = ["ein", "eine", "der", "die", "das", "kunde", "mieter", "eigentümer"];
      if (!STOP.includes(parts[parts.length - 1]?.toLowerCase() ?? "")) return { name, certain };
    }
  }
  return { name: null, certain: false };
}

function findAddress(text: string) {
  const street = text.match(
    /([A-ZÄÖÜ][a-zäöüß-]*(?:straße|strasse|str\.|weg|gasse|allee|platz|ring|damm|ufer|chaussee))\s+(\d{1,4}\s?[a-zA-Z]?)\b/,
  );
  const city = text.match(/\b(\d{5})\s+([A-ZÄÖÜ][a-zäöüß-]+(?:\s(?:an der|am|im)\s[A-ZÄÖÜ][a-zäöüß-]+)?)/);
  return {
    street: street ? `${street[1]} ${street[2]}`.trim() : null,
    postal_code: city ? city[1] : null,
    city: city ? city[2] : null,
  };
}

function detectTrade(lower: string): Extraction["trade"] {
  let best: Extraction["trade"] = "sonstiges";
  let bestScore = 0;
  for (const [trade, words] of Object.entries(TRADE_KEYWORDS) as [keyof typeof TRADE_KEYWORDS, string[]][]) {
    const score = words.filter((w) => lower.includes(w)).length;
    if (score > bestScore) {
      best = trade;
      bestScore = score;
    }
  }
  return best;
}

function summarize(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  const sentences = clean.split(/(?<=[.!?])\s+/).slice(0, 3).join(" ");
  const short = sentences.length > 400 ? `${sentences.slice(0, 397)}…` : sentences;
  return short || "Keine Zusammenfassung möglich.";
}

export function extractWithRules(input: ExtractionInput): Extraction {
  const text = input.text ?? "";
  const lower = text.toLowerCase();
  const emergencyWords = [...new Set([...DEFAULT_EMERGENCY, ...input.emergencyKeywords.map((k) => k.toLowerCase())])];
  const indicators = emergencyWords.filter((k) => k && lower.includes(k));
  const isHigh = HIGH.some((k) => lower.includes(k));
  const isLow = LOW.some((k) => lower.includes(k));
  const urgency: Extraction["urgency"] = indicators.length ? "emergency" : isHigh ? "high" : isLow ? "low" : "normal";

  const { name, certain } = findName(text);
  const address = findAddress(text);
  const uncertain: Extraction["uncertain_fields"] = [];
  if (name && !certain) uncertain.push("name");
  if ((address.street && !address.city) || (!address.street && address.city)) uncertain.push("address");
  const trade = detectTrade(lower);
  if (trade === "sonstiges") uncertain.push("trade");

  return {
    caller_name: name,
    phone: findPhone(text) ?? input.knownPhone ?? null,
    email: findEmail(text),
    ...address,
    problem: text.trim() ? summarize(text) : null,
    trade,
    urgency,
    summary_de: summarize(text),
    uncertain_fields: uncertain,
    emergency_indicators: indicators.slice(0, 10),
    requires_human_review: urgency === "emergency" || uncertain.length > 0,
  };
}

export const rulesExtractor: CallExtractor = {
  id: "rules",
  model: null,
  async extract(input) {
    return extractWithRules(input);
  },
};
