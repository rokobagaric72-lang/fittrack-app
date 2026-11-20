import { TZDate, tz } from "@date-fns/tz";
import { addDays, format, formatDistanceToNow, startOfDay, startOfWeek, subDays } from "date-fns";
import { de } from "date-fns/locale";

export const DEFAULT_TZ = "Europe/Berlin";

type DateInput = string | number | Date;

export function formatDate(value: DateInput, timeZone = DEFAULT_TZ): string {
  return format(new Date(value), "dd.MM.yyyy", { in: tz(timeZone), locale: de });
}

export function formatTime(value: DateInput, timeZone = DEFAULT_TZ): string {
  return format(new Date(value), "HH:mm", { in: tz(timeZone), locale: de });
}

export function formatDateTime(value: DateInput, timeZone = DEFAULT_TZ): string {
  return format(new Date(value), "dd.MM.yyyy, HH:mm", { in: tz(timeZone), locale: de });
}

export function formatWeekdayDate(value: DateInput, timeZone = DEFAULT_TZ): string {
  return format(new Date(value), "EEEE, d. MMMM yyyy", { in: tz(timeZone), locale: de });
}

export function formatRelative(value: DateInput): string {
  return formatDistanceToNow(new Date(value), { addSuffix: true, locale: de });
}

export function formatDuration(seconds: number): string {
  if (!seconds) return "–";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}:${String(s).padStart(2, "0")} min` : `${s} s`;
}

/** "2026-11-18T10:30" (lokal in timeZone) → ISO-UTC */
export function localInputToIso(value: string, timeZone = DEFAULT_TZ): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!m) throw new Error("Ungültiges Datumsformat");
  const [, y, mo, d, h, mi] = m.map(Number);
  const local = new TZDate(y, mo - 1, d, h, mi, 0, timeZone);
  return new Date(local.getTime()).toISOString();
}

/** ISO → "2026-11-18T10:30" in timeZone (für <input type="datetime-local">) */
export function isoToLocalInput(value: DateInput, timeZone = DEFAULT_TZ): string {
  return format(new Date(value), "yyyy-MM-dd'T'HH:mm", { in: tz(timeZone) });
}

/** ISO → "2026-11-18" in timeZone */
export function isoToDateInput(value: DateInput, timeZone = DEFAULT_TZ): string {
  return format(new Date(value), "yyyy-MM-dd", { in: tz(timeZone) });
}

export function todayInTz(timeZone = DEFAULT_TZ): string {
  return isoToDateInput(new Date(), timeZone);
}

export const PERIODS = {
  today: { label: "Heute", days: 1 },
  "7d": { label: "7 Tage", days: 7 },
  "30d": { label: "30 Tage", days: 30 },
  "90d": { label: "90 Tage", days: 90 },
} as const;
export type PeriodKey = keyof typeof PERIODS;

export function parsePeriod(value: unknown): PeriodKey {
  return typeof value === "string" && value in PERIODS ? (value as PeriodKey) : "7d";
}

/** Zeitraum [from, to) mit Tagesgrenzen in der Workspace-Zeitzone. */
export function periodRange(period: PeriodKey, timeZone = DEFAULT_TZ, now = new Date()) {
  const todayStart = startOfDay(now, { in: tz(timeZone) });
  const from = subDays(todayStart, PERIODS[period].days - 1);
  const to = addDays(todayStart, 1);
  return { from: new Date(from.getTime()), to: new Date(to.getTime()) };
}

export function dayRange(timeZone = DEFAULT_TZ, now = new Date()) {
  const start = startOfDay(now, { in: tz(timeZone) });
  return { from: new Date(start.getTime()), to: new Date(addDays(start, 1).getTime()) };
}

export function dayKey(value: DateInput, timeZone = DEFAULT_TZ): string {
  return format(new Date(value), "yyyy-MM-dd", { in: tz(timeZone) });
}

export function dayLabel(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return format(new Date(y, m - 1, d), "EEE dd.MM.", { locale: de });
}

export function weekStart(value: DateInput, timeZone = DEFAULT_TZ) {
  return startOfWeek(new Date(value), { in: tz(timeZone), weekStartsOn: 1 });
}

/** Nächste volle Stunde + offsetHours (für Formular-Vorbelegungen). */
export function nextFullHour(offsetHours = 0, now = new Date()): Date {
  const d = new Date(Math.ceil(now.getTime() / 3_600_000) * 3_600_000);
  return new Date(d.getTime() + offsetHours * 3_600_000);
}

/** Datum (yyyy-MM-dd) in `days` Tagen in der angegebenen Zeitzone. */
export function dateInputInDays(days: number, timeZone = DEFAULT_TZ, now = new Date()): string {
  return isoToDateInput(new Date(now.getTime() + days * 86_400_000), timeZone);
}

/** Begrüßung nach Tageszeit in der Workspace-Zeitzone. */
export function greeting(timeZone = DEFAULT_TZ, now = new Date()): string {
  const h = Number(format(now, "H", { in: tz(timeZone) }));
  if (h < 5) return "Gute Nacht";
  if (h < 11) return "Guten Morgen";
  if (h < 18) return "Guten Tag";
  return "Guten Abend";
}

export function todayLong(timeZone = DEFAULT_TZ, now = new Date()): string {
  return format(now, "EEEE, d. MMMM", { in: tz(timeZone), locale: de });
}
