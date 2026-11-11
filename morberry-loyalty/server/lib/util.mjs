import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

export const sha256 = (s) => createHash('sha256').update(s).digest('hex');
export const randomToken = (bytes = 32) => randomBytes(bytes).toString('base64url');
export const randomId = (prefix) => `${prefix}_${randomBytes(9).toString('base64url')}`;
export const randomDigits = (len) => String(randomInt(10 ** (len - 1), 10 ** len));

export function hmac(secret, value, bytes = 32) {
  return createHmac('sha256', secret).update(value).digest().subarray(0, bytes).toString('base64url');
}

/** Constant-time string comparison that does not leak length. */
export function safeEqual(a, b) {
  const da = createHash('sha256').update(String(a)).digest();
  const db = createHash('sha256').update(String(b)).digest();
  return timingSafeEqual(da, db);
}

export class HttpError extends Error {
  constructor(status, code, extra = {}) {
    super(code);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

export const isoNow = (now) => new Date(now()).toISOString();
