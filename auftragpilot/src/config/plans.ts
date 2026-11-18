/**
 * Zentrale Plan- und Preiskonfiguration.
 * Preise sind Anzeigewerte (netto, zzgl. USt.). Abgerechnet wird ausschließlich
 * über die in Stripe hinterlegten Preise (STRIPE_PRICE_* Umgebungsvariablen).
 */
export const PLAN_IDS = ["starter", "professional", "business"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export type Plan = {
  id: PlanId;
  name: string;
  priceMonthlyEur: number;
  description: string;
  limits: { callsPerMonth: number; leadsPerMonth: number; seats: number };
  features: string[];
  highlighted?: boolean;
};

export const PLANS: Record<PlanId, Plan> = {
  starter: {
    id: "starter",
    name: "Starter",
    priceMonthlyEur: 99,
    description: "Für kleine Betriebe, die Anfragen strukturiert erfassen wollen.",
    limits: { callsPerMonth: 150, leadsPerMonth: 100, seats: 2 },
    features: ["Anruf- und Lead-Verwaltung", "Rückrufe & Termine", "Angebots-Nachverfolgung", "2 Nutzer"],
  },
  professional: {
    id: "professional",
    name: "Professional",
    priceMonthlyEur: 199,
    description: "Für wachsende Teams mit KI-Unterstützung und Integrationen.",
    limits: { callsPerMonth: 500, leadsPerMonth: 400, seats: 5 },
    features: ["Alles aus Starter", "KI-Extraktion aus Gesprächen", "Telefonie- & n8n-Integration", "5 Nutzer"],
    highlighted: true,
  },
  business: {
    id: "business",
    name: "Business",
    priceMonthlyEur: 349,
    description: "Für Betriebe mit mehreren Teams und hohem Anrufaufkommen.",
    limits: { callsPerMonth: 1500, leadsPerMonth: 1200, seats: 15 },
    features: ["Alles aus Professional", "Erweiterte Nutzungslimits", "Priorisierter Support", "15 Nutzer"],
  },
};

export const SUBSCRIPTION_STATUS_LABEL: Record<string, string> = {
  trialing: "Testphase",
  active: "Aktiv",
  past_due: "Zahlung überfällig",
  canceled: "Gekündigt",
  incomplete: "Unvollständig",
  incomplete_expired: "Abgelaufen",
  unpaid: "Unbezahlt",
  paused: "Pausiert",
};
