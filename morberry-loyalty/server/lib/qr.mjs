/**
 * Member QR codes. They never contain a stamp count — only a card identifier and an HMAC signature.
 *
 *  - Web card:    MB1.<cardId>.<expiresUnix>.<nonce>.<sig>  short-lived (default 120 s), usable once for stamping
 *  - Wallet pass: MBW1.<cardId>.<qrVersion>.<sig>          static, because Apple Wallet cannot rotate barcodes;
 *                 protected by the signature, revocation (qrVersion), the duplicate window and idempotency keys
 */
import { randomBytes } from 'node:crypto';
import { HttpError, hmac, safeEqual } from './util.mjs';

const SIG_BYTES = 16;

export function createQr({ secret, now, ttlSeconds = 120 }) {
  function issueRotating(cardId) {
    const exp = Math.floor(now() / 1000) + ttlSeconds;
    const nonce = randomBytes(9).toString('base64url');
    const payload = `MB1.${cardId}.${exp}.${nonce}`;
    return { code: `${payload}.${hmac(secret, payload, SIG_BYTES)}`, expiresAt: exp * 1000 };
  }

  function walletCode(cardId, version) {
    const payload = `MBW1.${cardId}.${version}`;
    return `${payload}.${hmac(secret, payload, SIG_BYTES)}`;
  }

  /** @returns {{ kind: 'rotating'|'wallet', cardId: string, nonce?: string, expiresAt?: number, version?: number }} */
  function verify(code) {
    if (typeof code !== 'string' || code.length > 200) throw new HttpError(400, 'qr_invalid');
    const parts = code.trim().split('.');
    const sig = parts.pop();
    const payload = parts.join('.');
    if (!sig || !safeEqual(sig, hmac(secret, payload, SIG_BYTES))) throw new HttpError(400, 'qr_invalid');
    if (parts[0] === 'MB1' && parts.length === 4 && /^\d{8}$/.test(parts[1])) {
      const exp = Number(parts[2]) * 1000;
      if (!Number.isFinite(exp) || exp < now()) throw new HttpError(400, 'qr_expired');
      return { kind: 'rotating', cardId: parts[1], nonce: parts[3], expiresAt: exp };
    }
    if (parts[0] === 'MBW1' && parts.length === 3 && /^\d{8}$/.test(parts[1])) {
      return { kind: 'wallet', cardId: parts[1], version: Number(parts[2]) };
    }
    throw new HttpError(400, 'qr_invalid');
  }

  return { issueRotating, walletCode, verify };
}
