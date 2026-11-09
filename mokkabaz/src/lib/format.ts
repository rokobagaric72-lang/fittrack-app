const TZ = "Europe/Berlin";

export function formatDate(value: string | Date | null | undefined) {
  if (!value) return "–";
  return new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeZone: TZ }).format(new Date(value));
}

export function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return "–";
  return new Intl.DateTimeFormat("de-DE", { dateStyle: "medium", timeStyle: "short", timeZone: TZ }).format(
    new Date(value),
  );
}

export function formatRelative(value: string | Date | null | undefined) {
  if (!value) return "noch nie";
  const diff = (new Date(value).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat("de-DE", { numeric: "auto" });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), "second");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), "day");
  return formatDate(value);
}

export function firstName(fullName: string | null | undefined) {
  return (fullName ?? "").trim().split(/\s+/)[0] || "Gast";
}

export function initials(fullName: string | null | undefined) {
  const parts = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "M") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

/** Beginn des heutigen Tages in Europe/Berlin als Date (UTC-korrekt). */
export function startOfTodayBerlin(now = new Date()) {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const berlin = new Date(now.toLocaleString("en-US", { timeZone: TZ }));
  const utc = new Date(now.toLocaleString("en-US", { timeZone: "UTC" }));
  return new Date(new Date(`${ymd}T00:00:00Z`).getTime() - (berlin.getTime() - utc.getTime()));
}

/** Lokale Berliner Wanduhrzeit (YYYY-MM-DD + HH:MM:SS) → UTC-Date, inkl. Sommerzeit. */
export function berlinToUtc(ymd: string, hms = "00:00:00") {
  const guess = new Date(`${ymd}T${hms}Z`);
  const berlin = new Date(guess.toLocaleString("en-US", { timeZone: TZ }));
  const utc = new Date(guess.toLocaleString("en-US", { timeZone: "UTC" }));
  return new Date(guess.getTime() - (berlin.getTime() - utc.getTime()));
}

/** UTC-Zeitpunkt → Datum (YYYY-MM-DD) in Europe/Berlin, z. B. für <input type="date">. */
export function toBerlinYmd(value: string | Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
}
