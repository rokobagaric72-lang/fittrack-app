import { describe, expect, it } from "vitest";
import { createQrToken, verifyQrToken } from "../qr-token";

const SECRET = "test-secret-test-secret-test-secret-123";
const OTHER = "other-secret-other-secret-other-secret-1";
const PUBLIC_ID = "0123456789abcdef0123456789abcdef";

describe("QR-Token", () => {
  it("erzeugt verifizierbare Tokens ohne personenbezogene Daten", () => {
    const { token } = createQrToken(PUBLIC_ID, SECRET, 90, 1_800_000_000);
    expect(token).toMatch(/^MKB1\.[0-9a-f]{32}\.\d+\.[\w-]{22}\.[\w-]{43}$/);
    expect(token).not.toMatch(/@/);
    const res = verifyQrToken(token, SECRET, 1_800_000_010);
    expect(res).toMatchObject({ ok: true, publicId: PUBLIC_ID });
  });

  it("jeder Token hat eine eigene Nonce", () => {
    const a = createQrToken(PUBLIC_ID, SECRET);
    const b = createQrToken(PUBLIC_ID, SECRET);
    expect(a.token).not.toEqual(b.token);
  });

  it("lehnt abgelaufene Tokens ab", () => {
    const { token } = createQrToken(PUBLIC_ID, SECRET, 60, 1_800_000_000);
    expect(verifyQrToken(token, SECRET, 1_800_000_000 + 60 + 11)).toEqual({ ok: false, error: "expired" });
  });

  it("lehnt manipulierte Karten-IDs ab", () => {
    const { token } = createQrToken(PUBLIC_ID, SECRET);
    const parts = token.split(".");
    parts[1] = "f".repeat(32);
    expect(verifyQrToken(parts.join("."), SECRET)).toEqual({ ok: false, error: "bad_signature" });
  });

  it("lehnt verlängerte Ablaufzeit ab", () => {
    const { token } = createQrToken(PUBLIC_ID, SECRET);
    const parts = token.split(".");
    parts[2] = String(Number(parts[2]) + 3600);
    expect(verifyQrToken(parts.join("."), SECRET)).toEqual({ ok: false, error: "bad_signature" });
  });

  it("lehnt Tokens mit fremdem Schlüssel ab", () => {
    const { token } = createQrToken(PUBLIC_ID, OTHER);
    expect(verifyQrToken(token, SECRET)).toEqual({ ok: false, error: "bad_signature" });
  });

  it("lehnt Unsinn ab", () => {
    for (const t of [null, 42, "", "hallo", "MKB1.a.b.c.d", "x".repeat(500)]) {
      expect(verifyQrToken(t, SECRET).ok).toBe(false);
    }
  });

  it("verlangt ein ausreichend langes Secret", () => {
    expect(() => createQrToken(PUBLIC_ID, "kurz")).toThrow();
  });
});

import { berlinToUtc, startOfTodayBerlin, toBerlinYmd } from "../format";

describe("Zeitzonen-Helfer (Europe/Berlin)", () => {
  it("Winterzeit (UTC+1)", () => {
    expect(berlinToUtc("2026-01-15", "00:00:00").toISOString()).toBe("2026-01-14T23:00:00.000Z");
  });
  it("Sommerzeit (UTC+2)", () => {
    expect(berlinToUtc("2026-07-15", "23:59:59").toISOString()).toBe("2026-07-15T21:59:59.000Z");
  });
  it("Tagesbeginn & Datum", () => {
    const d = startOfTodayBerlin(new Date("2026-11-09T22:30:00Z")); // 23:30 in Berlin
    expect(d.toISOString()).toBe("2026-11-08T23:00:00.000Z");
    expect(toBerlinYmd("2026-11-09T23:30:00Z")).toBe("2026-11-10");
  });
});

import { createWalletToken, verifyWalletToken } from "../qr-token";

describe("Wallet-Token", () => {
  const S = "test-secret-test-secret-test-secret-123";
  const ID = "0123456789abcdef0123456789abcdef";
  it("ist verifizierbar und enthält die Version", () => {
    const t = createWalletToken(ID, 3, S);
    expect(verifyWalletToken(t, S)).toEqual({ ok: true, publicId: ID, version: 3 });
  });
  it("lehnt geänderte Version ab", () => {
    const t = createWalletToken(ID, 1, S).split(".");
    t[2] = "2";
    expect(verifyWalletToken(t.join("."), S)).toEqual({ ok: false, error: "bad_signature" });
  });
  it("ist nicht mit QR-Token austauschbar", () => {
    expect(verifyWalletToken(createQrToken(ID, S).token, S).ok).toBe(false);
    expect(verifyQrToken(createWalletToken(ID, 1, S), S).ok).toBe(false);
  });
});
