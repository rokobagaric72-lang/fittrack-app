/**
 * Einfacher In-Memory-Rate-Limiter (Sliding Window) pro Server-Instanz.
 * Für Produktion mit mehreren Instanzen (z. B. Vercel) sollte ein gemeinsamer
 * Speicher (Upstash Redis o. ä.) hinter derselben Schnittstelle genutzt werden.
 */
type Bucket = { hits: number[] };
const buckets = new Map<string, Bucket>();
const MAX_KEYS = 10_000;

export type RateLimitResult = { ok: boolean; remaining: number; retryAfterSeconds: number };

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): RateLimitResult {
  if (buckets.size > MAX_KEYS) buckets.clear();
  const bucket = buckets.get(key) ?? { hits: [] };
  bucket.hits = bucket.hits.filter((t) => t > now - windowMs);
  if (bucket.hits.length >= limit) {
    const retry = Math.ceil((bucket.hits[0] + windowMs - now) / 1000);
    buckets.set(key, bucket);
    return { ok: false, remaining: 0, retryAfterSeconds: Math.max(retry, 1) };
  }
  bucket.hits.push(now);
  buckets.set(key, bucket);
  return { ok: true, remaining: limit - bucket.hits.length, retryAfterSeconds: 0 };
}

export function resetRateLimits() {
  buckets.clear();
}
