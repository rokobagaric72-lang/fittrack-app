import { describe, expect, it } from "vitest";
import { extractWithRules } from "@/integrations/llm/rules";
import { finalizeExtraction } from "@/integrations/llm/safety";

const meta = { provider: "anthropic" as const, model: "test-model", notes: [] };

describe("Regelbasierte Extraktion", () => {
  it("erkennt Name, Telefon, Adresse und Notfall", () => {
    const r = extractWithRules({
      text: "Guten Tag, mein Name ist Jana Beispiel. Rohrbruch in der Küche! Adresse: Hauptstraße 5, 80331 München. Rückruf unter 089 1234567.",
      emergencyKeywords: [],
    });
    expect(r.caller_name).toBe("Jana Beispiel");
    expect(r.phone).toBe("089 1234567");
    expect(r.street).toBe("Hauptstraße 5");
    expect(r.postal_code).toBe("80331");
    expect(r.city).toBe("München");
    expect(r.urgency).toBe("emergency");
    expect(r.trade).toBe("sanitaer");
    expect(r.requires_human_review).toBe(true);
  });

  it("stuft Beratungsanfragen niedrig ein und erfindet keine Angaben", () => {
    const r = extractWithRules({ text: "Ich hätte gern eine Beratung zur Wärmepumpe, keine Eile.", emergencyKeywords: [] });
    expect(r.urgency).toBe("low");
    expect(r.trade).toBe("heizung");
    expect(r.caller_name).toBeNull();
    expect(r.phone).toBeNull();
    expect(r.street).toBeNull();
  });

  it("berücksichtigt betriebsspezifische Notfall-Stichworte", () => {
    const r = extractWithRules({ text: "Die Fußbodenheizung pfeift seltsam.", emergencyKeywords: ["pfeift"] });
    expect(r.urgency).toBe("emergency");
  });

  it("nutzt die Caller-ID, wenn im Text keine Nummer steht", () => {
    const r = extractWithRules({ text: "Heizung ist ausgefallen.", knownPhone: "+49 30 999", emergencyKeywords: [] });
    expect(r.phone).toBe("+49 30 999");
    expect(r.urgency).toBe("high");
  });
});

describe("Sicherheits-Nachbearbeitung", () => {
  const input = { text: "Mein Name ist Paul Prüfer, Telefon 0171 2223334. Heizung defekt.", emergencyKeywords: [] };
  const base = {
    caller_name: "Paul Prüfer", phone: "0171 2223334", email: null, street: null, postal_code: null, city: null,
    problem: "Heizung defekt", trade: "heizung", urgency: "high", summary_de: "Heizung defekt.",
    uncertain_fields: [], emergency_indicators: [], requires_human_review: false,
  };

  it("validiert gegen das JSON-Schema und fällt bei Fehlern auf Regeln zurück", () => {
    const r = finalizeExtraction({ foo: "bar" }, input, meta);
    expect(r.provider).toBe("rules");
    expect(r.notes.join(" ")).toContain("Schema");
  });

  it("markiert halluzinierte Telefonnummern und Namen als unsicher", () => {
    const r = finalizeExtraction({ ...base, phone: "0900 666666", caller_name: "Herbert Erfunden" }, input, meta);
    expect(r.uncertain_fields).toEqual(expect.arrayContaining(["phone", "name"]));
    expect(r.requires_human_review).toBe(true);
  });

  it("erzwingt menschliche Prüfung bei Notfällen", () => {
    const r = finalizeExtraction({ ...base, urgency: "emergency" }, input, meta);
    expect(r.requires_human_review).toBe(true);
  });

  it("markiert verbindliche Zusagen in Zusammenfassungen", () => {
    const r = finalizeExtraction({ ...base, summary_de: "Termin ist bestätigt, wir kommen morgen." }, input, meta);
    expect(r.requires_human_review).toBe(true);
    expect(r.notes.join(" ")).toContain("Zusage");
  });

  it("lässt korrekte Ergebnisse unverändert", () => {
    const r = finalizeExtraction(base, input, meta);
    expect(r.uncertain_fields).toEqual([]);
    expect(r.requires_human_review).toBe(false);
    expect(r.provider).toBe("anthropic");
  });
});
