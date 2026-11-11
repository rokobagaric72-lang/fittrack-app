import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Signierte, kurzlebige QR-Tokens.
 *
 * Format:  MKB1.<publicId>.<expUnix>.<nonce>.<signatur>
 *  - publicId: 32 Hex-Zeichen, zufällig, KEINE personenbezogenen Daten
 *  - exp:      Ablaufzeit (Unix-Sekunden) – Tokens leben standardmäßig 90 s
 *  - nonce:    128 Bit Zufall – wird beim Scan in der DB verbraucht (Replay-Schutz)
 *  - signatur: HMAC-SHA256 (base64url) über alle vorherigen Teile
 *
 * Ein manipulierter, abgelaufener oder fremd erzeugter Code wird abgelehnt,
 * bevor die Datenbank überhaupt angefragt wird.
 */
const PREFIX = "MKB1";
const PUBLIC_ID_RE = /^[0-9a-f]{32}$/;
const NONCE_RE = /^[A-Za-z0-9_-]{22}$/;
const SIG_RE = /^[A-Za-z0-9_-]{43}$/;
const CLOCK_SKEW_SECONDS = 10;

export type QrVerifyResult =
  | { ok: true; publicId: string; nonce: string; expiresAt: number }
  | { ok: false; error: "malformed" | "bad_signature" | "expired" };

function sign(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

function assertSecret(secret: string) {
  if (!secret || secret.length < 32) {
    throw new Error("QR_SIGNING_SECRET fehlt oder ist zu kurz (mind. 32 Zeichen).");
  }
}

export function createQrToken(
  publicId: string,
  secret: string,
  ttlSeconds = 90,
  now = Math.floor(Date.now() / 1000),
) {
  assertSecret(secret);
  if (!PUBLIC_ID_RE.test(publicId)) throw new Error("Ungültige Karten-ID");
  const exp = now + Math.max(15, Math.min(ttlSeconds, 600));
  const nonce = randomBytes(16).toString("base64url");
  const payload = `${PREFIX}.${publicId}.${exp}.${nonce}`;
  return { token: `${payload}.${sign(payload, secret)}`, expiresAt: exp };
}

export function verifyQrToken(
  token: unknown,
  secret: string,
  now = Math.floor(Date.now() / 1000),
): QrVerifyResult {
  assertSecret(secret);
  if (typeof token !== "string" || token.length > 200) return { ok: false, error: "malformed" };
  const parts = token.trim().split(".");
  if (parts.length !== 5) return { ok: false, error: "malformed" };
  const [prefix, publicId, expStr, nonce, sig] = parts;
  if (
    prefix !== PREFIX ||
    !PUBLIC_ID_RE.test(publicId) ||
    !/^\d{9,11}$/.test(expStr) ||
    !NONCE_RE.test(nonce) ||
    !SIG_RE.test(sig)
  ) {
    return { ok: false, error: "malformed" };
  }
  const expected = Buffer.from(sign(`${prefix}.${publicId}.${expStr}.${nonce}`, secret));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return { ok: false, error: "bad_signature" };
  }
  const exp = Number(expStr);
  if (exp + CLOCK_SKEW_SECONDS < now) return { ok: false, error: "expired" };
  return { ok: true, publicId, nonce, expiresAt: exp };
}

/* ------------------------------------------------------------------ */
/* Apple-Wallet-Token                                                   */
/* ------------------------------------------------------------------ */
/**
 * Wallet-Pässe zeigen einen STATISCHEN Barcode. Er ist signiert und enthält
 * eine Versionsnummer: Erhöht der Admin die Version (Pass widerrufen), wird
 * der alte Barcode ungültig.  Format: MKBW1.<publicId>.<version>.<signatur>
 */
const WALLET_PREFIX = "MKBW1";

export function createWalletToken(publicId: string, version: number, secret: string) {
  assertSecret(secret);
  if (!PUBLIC_ID_RE.test(publicId) || !Number.isInteger(version) || version < 1) throw new Error("Ungültige Wallet-Daten");
  const payload = `${WALLET_PREFIX}.${publicId}.${version}`;
  return `${payload}.${sign(`wallet:${payload}`, secret)}`;
}

export type WalletVerifyResult =
  | { ok: true; publicId: string; version: number }
  | { ok: false; error: "malformed" | "bad_signature" };

export function verifyWalletToken(token: unknown, secret: string): WalletVerifyResult {
  assertSecret(secret);
  if (typeof token !== "string" || token.length > 200) return { ok: false, error: "malformed" };
  const parts = token.trim().split(".");
  if (parts.length !== 4) return { ok: false, error: "malformed" };
  const [prefix, publicId, versionStr, sig] = parts;
  if (prefix !== WALLET_PREFIX || !PUBLIC_ID_RE.test(publicId) || !/^\d{1,6}$/.test(versionStr) || !SIG_RE.test(sig)) {
    return { ok: false, error: "malformed" };
  }
  const expected = Buffer.from(sign(`wallet:${prefix}.${publicId}.${versionStr}`, secret));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return { ok: false, error: "bad_signature" };
  return { ok: true, publicId, version: Number(versionStr) };
}
