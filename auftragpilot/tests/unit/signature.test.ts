import { describe, expect, it } from "vitest";
import { signPayload, verifySignature } from "@/integrations/telephony/signature";

const secret = "whsec_test";
const body = JSON.stringify({ hello: "welt" });

describe("Webhook-Signatur", () => {
  it("akzeptiert korrekte Signaturen", () => {
    expect(verifySignature(body, signPayload(secret, body), secret)).toEqual({ ok: true });
  });
  it("lehnt veränderten Body ab", () => {
    expect(verifySignature(body + " ", signPayload(secret, body), secret)).toEqual({ ok: false, reason: "mismatch" });
  });
  it("lehnt falsches Secret ab", () => {
    expect(verifySignature(body, signPayload("anders", body), secret).ok).toBe(false);
  });
  it("lehnt abgelaufene Zeitstempel ab (Replay-Schutz)", () => {
    const old = Math.floor(Date.now() / 1000) - 3600;
    expect(verifySignature(body, signPayload(secret, body, old), secret)).toEqual({ ok: false, reason: "expired" });
  });
  it("lehnt fehlende oder kaputte Header ab", () => {
    expect(verifySignature(body, null, secret)).toEqual({ ok: false, reason: "missing_signature" });
    expect(verifySignature(body, "t=abc,v1=xyz", secret)).toEqual({ ok: false, reason: "bad_format" });
  });
});
