import type { BadgeVariant } from "@/components/ui/badge";

type LabelMap<K extends string> = Record<K, { label: string; variant: BadgeVariant }>;

export const LEAD_STATUSES = ["new", "contacted", "appointment_scheduled", "offer_created", "won", "lost"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];
export const LEAD_STATUS: LabelMap<LeadStatus> = {
  new: { label: "Neu", variant: "info" },
  contacted: { label: "Kontaktiert", variant: "accent" },
  appointment_scheduled: { label: "Termin vereinbart", variant: "secondary" },
  offer_created: { label: "Angebot erstellt", variant: "warning" },
  won: { label: "Gewonnen", variant: "success" },
  lost: { label: "Verloren", variant: "muted" },
};

export const URGENCIES = ["low", "normal", "high", "emergency"] as const;
export type Urgency = (typeof URGENCIES)[number];
export const URGENCY: LabelMap<Urgency> = {
  low: { label: "Niedrig", variant: "muted" },
  normal: { label: "Normal", variant: "outline" },
  high: { label: "Hoch", variant: "warning" },
  emergency: { label: "Notfall", variant: "danger" },
};

export const LEAD_SOURCES = ["phone", "website", "manual", "integration"] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];
export const LEAD_SOURCE: Record<LeadSource, string> = {
  phone: "Telefon",
  website: "Website",
  manual: "Manuell",
  integration: "Integration",
};

export const TRADES = ["sanitaer", "heizung", "klima", "sonstiges"] as const;
export type Trade = (typeof TRADES)[number];
export const TRADE: Record<Trade, string> = {
  sanitaer: "Sanitär",
  heizung: "Heizung",
  klima: "Klima / Lüftung",
  sonstiges: "Sonstiges",
};

export const WORKSPACE_TRADES = ["shk", "sanitaer", "heizung", "klima", "sonstiges"] as const;
export type WorkspaceTrade = (typeof WORKSPACE_TRADES)[number];
export const WORKSPACE_TRADE: Record<WorkspaceTrade, string> = {
  shk: "Sanitär, Heizung, Klima (SHK)",
  sanitaer: "Sanitär",
  heizung: "Heizung",
  klima: "Klima / Lüftung",
  sonstiges: "Sonstiges Handwerk",
};

export const CALL_STATUSES = ["new", "processed", "callback_required", "closed"] as const;
export type CallStatus = (typeof CALL_STATUSES)[number];
export const CALL_STATUS: LabelMap<CallStatus> = {
  new: { label: "Neu", variant: "info" },
  processed: { label: "Bearbeitet", variant: "accent" },
  callback_required: { label: "Rückruf erforderlich", variant: "warning" },
  closed: { label: "Abgeschlossen", variant: "muted" },
};

export const CALL_OUTCOMES = ["answered", "missed", "voicemail"] as const;
export type CallOutcome = (typeof CALL_OUTCOMES)[number];
export const CALL_OUTCOME: LabelMap<CallOutcome> = {
  answered: { label: "Angenommen", variant: "success" },
  missed: { label: "Verpasst", variant: "danger" },
  voicemail: { label: "Mailbox", variant: "warning" },
};

export const APPOINTMENT_STATUSES = ["proposed", "confirmed", "completed", "cancelled"] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];
export const APPOINTMENT_STATUS: LabelMap<AppointmentStatus> = {
  proposed: { label: "Vorgeschlagen", variant: "warning" },
  confirmed: { label: "Bestätigt", variant: "success" },
  completed: { label: "Abgeschlossen", variant: "muted" },
  cancelled: { label: "Abgesagt", variant: "danger" },
};

export const CALLBACK_STATUSES = ["open", "done", "cancelled"] as const;
export type CallbackStatus = (typeof CALLBACK_STATUSES)[number];
export const CALLBACK_STATUS: LabelMap<CallbackStatus> = {
  open: { label: "Offen", variant: "info" },
  done: { label: "Erledigt", variant: "success" },
  cancelled: { label: "Verworfen", variant: "muted" },
};

export const OFFER_STATUSES = ["open", "followed_up", "accepted", "declined"] as const;
export type OfferStatus = (typeof OFFER_STATUSES)[number];
export const OFFER_STATUS: LabelMap<OfferStatus> = {
  open: { label: "Offen", variant: "info" },
  followed_up: { label: "Nachgefasst", variant: "warning" },
  accepted: { label: "Angenommen", variant: "success" },
  declined: { label: "Abgelehnt", variant: "muted" },
};

export const INTEGRATION_STATUS: LabelMap<"not_connected" | "demo" | "configured" | "connected" | "error"> = {
  not_connected: { label: "Nicht verbunden", variant: "muted" },
  demo: { label: "Demo-Modus", variant: "warning" },
  configured: { label: "Konfiguriert (ungetestet)", variant: "info" },
  connected: { label: "Verbunden", variant: "success" },
  error: { label: "Fehler", variant: "danger" },
};

export const TIMEZONES = [
  "Europe/Berlin",
  "Europe/Vienna",
  "Europe/Zurich",
  "Europe/Luxembourg",
  "Europe/Amsterdam",
] as const;
