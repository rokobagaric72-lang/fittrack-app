import { describe, expect, it } from "vitest";
import { localInputToIso, isoToLocalInput, periodRange } from "@/lib/dates";
import { parseEuroToCents } from "@/lib/format";
import { rateLimit, resetRateLimits } from "@/lib/rate-limit";
import { sanitizeSearch } from "@/server/queries/search";
import { can } from "@/server/auth/permissions";
import { appointmentSchema } from "@/validation/scheduling";

describe("Zeitzone Europe/Berlin", () => {
  it("wandelt lokale Eingaben korrekt in UTC (Winterzeit)", () => {
    expect(localInputToIso("2026-01-15T09:00", "Europe/Berlin")).toBe("2026-01-15T08:00:00.000Z");
  });
  it("wandelt lokale Eingaben korrekt in UTC (Sommerzeit)", () => {
    expect(localInputToIso("2026-07-15T09:00", "Europe/Berlin")).toBe("2026-07-15T07:00:00.000Z");
    expect(isoToLocalInput("2026-07-15T07:00:00.000Z", "Europe/Berlin")).toBe("2026-07-15T09:00");
  });
  it("berechnet Tagesgrenzen in der Workspace-Zeitzone", () => {
    const { from } = periodRange("today", "Europe/Berlin", new Date("2026-03-10T23:30:00Z"));
    expect(from.toISOString()).toBe("2026-03-10T23:00:00.000Z");
  });
});

describe("Hilfsfunktionen", () => {
  it("parst Euro-Beträge", () => {
    expect(parseEuroToCents("1.250,50")).toBe(125050);
    expect(parseEuroToCents("99")).toBe(9900);
    expect(parseEuroToCents("12.5")).toBe(1250);
    expect(parseEuroToCents("abc")).toBeNull();
  });
  it("entfernt Filter-Syntax aus Suchbegriffen (Injection-Schutz)", () => {
    expect(sanitizeSearch("name.eq.x),or(id.gt.0")).toBe("name eq x or id gt 0");
    expect(sanitizeSearch(42)).toBe("");
  });
  it("Rate-Limit greift nach dem Limit", () => {
    resetRateLimits();
    for (let i = 0; i < 3; i++) expect(rateLimit("k", 3, 1000, 1000).ok).toBe(true);
    expect(rateLimit("k", 3, 1000, 1000).ok).toBe(false);
    expect(rateLimit("k", 3, 1000, 2500).ok).toBe(true);
  });
});

describe("Rollen", () => {
  it("Mitarbeiter dürfen keine Inhaber-Aktionen", () => {
    expect(can("member", "records.write")).toBe(true);
    expect(can("member", "leads.delete")).toBe(false);
    expect(can("member", "billing.manage")).toBe(false);
    expect(can("owner", "billing.manage")).toBe(true);
  });
});

describe("Terminvalidierung", () => {
  const base = { title: "T", description: "", location: "", startsAt: "2026-05-01T10:00", endsAt: "2026-05-01T11:00",
    leadId: "", assignedTo: "", reminderMinutes: "" as const };
  it("verlangt Kundenbestätigung für gebuchte Termine", () => {
    expect(appointmentSchema.safeParse({ ...base, status: "confirmed", customerConfirmed: false }).success).toBe(false);
    expect(appointmentSchema.safeParse({ ...base, status: "confirmed", customerConfirmed: true }).success).toBe(true);
    expect(appointmentSchema.safeParse({ ...base, status: "proposed", customerConfirmed: false }).success).toBe(true);
  });
  it("verlangt Ende nach Beginn", () => {
    expect(appointmentSchema.safeParse({ ...base, endsAt: "2026-05-01T09:00", status: "proposed", customerConfirmed: false }).success).toBe(false);
  });
});
