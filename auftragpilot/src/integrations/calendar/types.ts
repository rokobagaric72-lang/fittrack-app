/**
 * Kalenderintegration – SPÄTERE ERWEITERUNG (noch kein Adapter implementiert).
 *
 * Geplante Adapter: Google Calendar, Microsoft 365, CalDAV.
 * Ein Adapter muss ausschließlich diese Schnittstelle erfüllen; die App
 * synchronisiert nur Termine, die vom Kunden bestätigt wurden.
 */
export type CalendarEvent = {
  externalId?: string;
  title: string;
  description?: string;
  location?: string;
  startsAt: string; // ISO (UTC)
  endsAt: string; // ISO (UTC)
  timeZone: string; // z. B. Europe/Berlin
};

export interface CalendarProvider {
  readonly id: "google" | "microsoft" | "caldav";
  /** OAuth-/Zugangsprüfung – darf erst danach als „verbunden“ gelten. */
  testConnection(): Promise<{ ok: boolean; error?: string }>;
  upsertEvent(event: CalendarEvent): Promise<{ externalId: string }>;
  deleteEvent(externalId: string): Promise<void>;
}

export const CALENDAR_PROVIDERS_AVAILABLE: CalendarProvider["id"][] = [];
