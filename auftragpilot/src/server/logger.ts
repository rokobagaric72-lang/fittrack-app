import "server-only";

/**
 * Minimaler strukturierter Logger.
 * Regel: niemals personenbezogene Daten, Tokens, Payloads oder Secrets loggen –
 * nur technische Kennungen (IDs, Codes, Zähler).
 */
type Meta = Record<string, string | number | boolean | null | undefined>;

const REDACT = /(email|phone|name|token|secret|key|password|transcript|summary|address)/i;

function sanitize(meta?: Meta): Meta | undefined {
  if (!meta) return undefined;
  const out: Meta = {};
  for (const [k, v] of Object.entries(meta)) out[k] = REDACT.test(k) ? "[redacted]" : v;
  return out;
}

function write(level: "info" | "warn" | "error", event: string, meta?: Meta) {
  if (process.env.NODE_ENV === "test") return;
  const line = JSON.stringify({ level, event, ...sanitize(meta), ts: new Date().toISOString() });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}

export const logger = {
  info: (event: string, meta?: Meta) => write("info", event, meta),
  warn: (event: string, meta?: Meta) => write("warn", event, meta),
  error: (event: string, meta?: Meta) => write("error", event, meta),
};
