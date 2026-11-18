/**
 * Bereinigt Suchbegriffe für PostgREST-Filter (.or / ilike):
 * entfernt Zeichen mit Syntaxbedeutung, verhindert Filter-Injection.
 */
export function sanitizeSearch(q: unknown, max = 80): string {
  if (typeof q !== "string") return "";
  return q
    .replace(/[,()*%\\:"'.]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export function ilikeOr(columns: string[], term: string): string {
  return columns.map((c) => `${c}.ilike.%${term}%`).join(",");
}

export const PAGE_SIZE = 25;

export function parsePage(v: unknown): number {
  const n = typeof v === "string" ? Number.parseInt(v, 10) : 1;
  return Number.isFinite(n) && n > 0 && n < 10_000 ? n : 1;
}

export function pickEnum<T extends readonly string[]>(values: T, v: unknown): T[number] | undefined {
  return typeof v === "string" && (values as readonly string[]).includes(v) ? (v as T[number]) : undefined;
}
