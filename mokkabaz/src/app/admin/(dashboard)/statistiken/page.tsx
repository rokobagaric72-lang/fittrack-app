import Link from "next/link";
import { loadStats } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/page-header";
import { StatTile } from "@/components/admin/stat-tile";
import { ColumnChart } from "@/components/admin/column-chart";
import { Card, SectionTitle } from "@/components/ui/card";

export const metadata = { title: "Admin · Statistiken" };

const RANGES = [7, 30, 90, 365];
const DOW = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const DOW_LONG = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];

function bucket(daily: { day: string; visits: number; signups: number }[], days: number) {
  // Für lange Zeiträume wochen- bzw. monatsweise zusammenfassen
  if (days <= 31) return daily.map((d) => ({ ...d, label: new Date(d.day + "T12:00:00Z").toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }), longLabel: new Date(d.day + "T12:00:00Z").toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "long" }) }));
  const size = days <= 90 ? 7 : 30;
  const out: { label: string; longLabel: string; visits: number; signups: number }[] = [];
  for (let i = 0; i < daily.length; i += size) {
    const chunk = daily.slice(i, i + size);
    const from = new Date(chunk[0].day + "T12:00:00Z");
    const to = new Date(chunk[chunk.length - 1].day + "T12:00:00Z");
    out.push({
      label: from.toLocaleDateString("de-DE", size === 7 ? { day: "2-digit", month: "2-digit" } : { month: "short" }),
      longLabel: `${from.toLocaleDateString("de-DE")} – ${to.toLocaleDateString("de-DE")}`,
      visits: chunk.reduce((s, d) => s + d.visits, 0),
      signups: chunk.reduce((s, d) => s + d.signups, 0),
    });
  }
  return out;
}

export default async function StatsPage({ searchParams }: PageProps<"/admin/statistiken">) {
  const sp = await searchParams;
  const days = RANGES.includes(Number(sp.tage)) ? Number(sp.tage) : 30;
  const s = await loadStats(days);
  const series = bucket(s.daily, days);
  const unitLabel = days <= 31 ? "Tag" : days <= 90 ? "Woche" : "Monat";
  const avgStamps = s.visits_period ? (s.stamps_period / s.visits_period).toFixed(1).replace(".", ",") : "0";
  const redemption = s.rewards_earned ? Math.round((s.rewards_redeemed / s.rewards_earned) * 100) : 0;

  return (
    <>
      <PageHeader eyebrow="Auswertungen" title="Statistiken">
        <div className="flex rounded-full bg-cream-200 p-1 text-sm font-semibold" role="tablist" aria-label="Zeitraum">
          {RANGES.map((r) => (
            <Link
              key={r}
              href={`/admin/statistiken?tage=${r}`}
              role="tab"
              aria-selected={r === days}
              className={`rounded-full px-3.5 py-1.5 ${r === days ? "bg-white shadow-soft" : "text-coffee-800/70"}`}
            >
              {r === 365 ? "1 Jahr" : `${r} Tage`}
            </Link>
          ))}
        </div>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile tone="dark" label={`Besuche (${days} T.)`} value={s.visits_period} hint={`Ø ${avgStamps} Stempel pro Besuch`} />
        <StatTile label="Aktive Kunden" value={s.customers_active} hint={`von ${s.customers_total} registrierten`} />
        <StatTile label="Neue Kunden" value={s.customers_new} hint={`im Zeitraum`} />
        <StatTile label="Einlösequote" value={`${redemption} %`} hint={`${s.rewards_redeemed} von ${s.rewards_earned} Prämien`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <ColumnChart title={`Besuche pro ${unitLabel}`} unit="Besuche" data={series.map((d) => ({ label: d.label, longLabel: d.longLabel, value: d.visits }))} labelEvery={Math.ceil(series.length / 6)} />
        </Card>
        <Card>
          <ColumnChart title={`Neuregistrierungen pro ${unitLabel}`} unit="Anmeldungen" data={series.map((d) => ({ label: d.label, longLabel: d.longLabel, value: d.signups }))} labelEvery={Math.ceil(series.length / 6)} />
        </Card>
        <Card>
          <ColumnChart title="Besuche nach Uhrzeit" unit="Besuche" labelEvery={2} data={s.hourly.map((h) => ({ label: `${h.hour}`, longLabel: `${h.hour}:00 – ${h.hour + 1}:00 Uhr`, value: h.visits }))} />
        </Card>
        <Card>
          <ColumnChart
            title="Besuche nach Wochentag"
            unit="Besuche"
            data={[1, 2, 3, 4, 5, 6, 0].map((d) => ({ label: DOW[d], longLabel: DOW_LONG[d], value: s.weekday.find((w) => w.dow === d)?.visits ?? 0 }))}
          />
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle eyebrow="Team" title="Stempelvergabe nach Mitarbeiter" />
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-coffee-800/60">
              <tr><th className="pb-2 font-semibold">Mitarbeiter</th><th className="pb-2 text-right font-semibold">Besuche</th><th className="pb-2 text-right font-semibold">Stempel</th></tr>
            </thead>
            <tbody className="divide-y divide-sand-300/60">
              {s.staff_activity.map((a) => (
                <tr key={a.id}><td className="py-2">{a.full_name}</td><td className="py-2 text-right tabular-nums">{a.visits}</td><td className="py-2 text-right tabular-nums">{a.stamps}</td></tr>
              ))}
              {s.staff_activity.length === 0 && <tr><td colSpan={3} className="py-4 text-center text-coffee-800/60">Keine Daten im Zeitraum.</td></tr>}
            </tbody>
          </table>
        </Card>
        <Card>
          <SectionTitle eyebrow="Gesamt" title="Programm seit Start" />
          <dl className="grid grid-cols-2 gap-y-3 text-sm">
            <dt className="text-coffee-800/60">Vergebene Stempel (alle Arten)</dt><dd className="text-right font-semibold tabular-nums">{s.stamps_total.toLocaleString("de-DE")}</dd>
            <dt className="text-coffee-800/60">davon durch Einkäufe</dt><dd className="text-right font-semibold tabular-nums">{s.stamps_scanned.toLocaleString("de-DE")}</dd>
            <dt className="text-coffee-800/60">Prämien freigeschaltet</dt><dd className="text-right font-semibold tabular-nums">{s.rewards_earned}</dd>
            <dt className="text-coffee-800/60">Prämien offen</dt><dd className="text-right font-semibold tabular-nums">{s.rewards_open}</dd>
            <dt className="text-coffee-800/60">Gesperrte Konten</dt><dd className="text-right font-semibold tabular-nums">{s.customers_blocked}</dd>
            <dt className="text-coffee-800/60">Teammitglieder</dt><dd className="text-right font-semibold tabular-nums">{s.staff_total}</dd>
          </dl>
        </Card>
      </div>
    </>
  );
}
