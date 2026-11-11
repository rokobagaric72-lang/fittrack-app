import Link from "next/link";
import { loadStats, profileNames } from "@/lib/data/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/admin/page-header";
import { StatTile } from "@/components/admin/stat-tile";
import { ColumnChart } from "@/components/admin/column-chart";
import { Card, SectionTitle } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { formatRelative } from "@/lib/format";
import { STAMP_KIND_LABEL } from "@/lib/messages";

export const metadata = { title: "Admin · Übersicht" };

export default async function AdminDashboard() {
  const admin = createAdminClient();
  const [stats, { data: recent }] = await Promise.all([
    loadStats(30),
    admin
      .from("stamp_transactions")
      .select("id, delta, kind, created_at, customer_id, actor_id")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);
  const names = await profileNames((recent ?? []).flatMap((r) => [r.customer_id, r.actor_id]));
  const last14 = stats.daily.slice(-14);
  const redemptionRate = stats.rewards_earned ? Math.round((stats.rewards_redeemed / stats.rewards_earned) * 100) : 0;

  return (
    <>
      <PageHeader eyebrow="Mokkabaz · Groß-Gerau" title="Übersicht">
        <ButtonLink href="/mitarbeiter" variant="primary">
          Scanner öffnen
        </ButtonLink>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile tone="dark" label="Registrierte Kunden" value={stats.customers_total} hint={`+${stats.customers_new} in 30 Tagen`} />
        <StatTile label="Aktive Kunden (30 T.)" value={stats.customers_active} hint="mind. 1 Besuch mit Stempel" />
        <StatTile label="Vergebene Stempel" value={stats.stamps_total} hint={`${stats.stamps_period} in 30 Tagen`} />
        <StatTile label="Eingelöste Prämien" value={stats.rewards_redeemed} hint={`${stats.rewards_open} offen · ${redemptionRate} % Einlösequote`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <ColumnChart
            title="Besuche pro Tag (letzte 14 Tage)"
            unit="Besuche"
            labelEvery={2}
            data={last14.map((d) => {
              const date = new Date(d.day + "T12:00:00Z");
              return {
                label: date.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" }),
                longLabel: date.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" }),
                value: d.visits,
              };
            })}
          />
        </Card>
        <Card>
          <SectionTitle title="Stammgäste" eyebrow="Top 5" />
          <ol className="space-y-3">
            {stats.top_customers.map((c, i) => (
              <li key={c.id}>
                <Link href={`/admin/kunden/${c.id}`} className="flex items-center gap-3 rounded-xl hover:bg-cream-200/60">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cream-200 text-xs font-bold">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{c.full_name || "–"}</span>
                  <span className="text-sm text-coffee-800/70 tabular-nums">{c.lifetime_stamps} Stempel</span>
                </Link>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <Card className="mt-6">
        <SectionTitle eyebrow="Live" title="Letzte Buchungen" action={<Link href="/admin/protokoll" className="text-sm font-semibold underline-offset-4 hover:underline">Audit-Log</Link>} />
        <div className="divide-y divide-sand-300/60">
          {(recent ?? []).map((t) => (
            <div key={t.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <div className="min-w-0">
                <Link href={`/admin/kunden/${t.customer_id}`} className="font-semibold hover:underline">
                  {names.get(t.customer_id) ?? "Kunde"}
                </Link>
                <span className="text-coffee-800/60">
                  {" "}· {STAMP_KIND_LABEL[t.kind]}
                  {t.actor_id && ` · ${names.get(t.actor_id) ?? ""}`}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="text-xs text-coffee-800/55">{formatRelative(t.created_at)}</span>
                <span className={`w-8 text-right font-semibold tabular-nums ${t.delta > 0 ? "text-success-600" : "text-coffee-800/60"}`}>
                  {t.delta > 0 ? `+${t.delta}` : t.delta}
                </span>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
