import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/admin/page-header";
import { Badge, Card } from "@/components/ui/card";
import { formatDate, formatRelative } from "@/lib/format";
import { ROLE_LABEL } from "@/lib/messages";

export const metadata = { title: "Admin · Kunden" };

const PAGE_SIZE = 25;

export default async function CustomersPage({ searchParams }: PageProps<"/admin/kunden">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const filter = typeof sp.filter === "string" ? sp.filter : "alle";
  const page = Math.max(1, Number(sp.seite) || 1);
  const admin = createAdminClient();

  // Suche über Name, E-Mail, Kartencode
  let query = admin
    .from("profiles")
    .select("id, full_name, email, role, is_blocked, created_at, last_visit_at, loyalty_cards!inner(short_code, stamps, lifetime_stamps, rewards_earned)", { count: "exact" });
  if (q) {
    const safe = q.replace(/[%,()*\\]/g, " ");
    const compact = safe.toUpperCase().replace("-", "");
    query = /^[0-9A-F]{8}$/.test(compact)
      ? query.eq("loyalty_cards.short_code", `${compact.slice(0, 4)}-${compact.slice(4)}`)
      : query.or(`full_name.ilike.%${safe}%,email.ilike.%${safe}%`);
  }
  if (filter === "gesperrt") query = query.eq("is_blocked", true);
  if (filter === "team") query = query.in("role", ["staff", "admin"]);
  if (filter === "kunden") query = query.eq("role", "customer");
  const { data, count } = await query
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  const link = (params: Record<string, string | number>) => {
    const u = new URLSearchParams({ ...(q && { q }), ...(filter !== "alle" && { filter }), ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) });
    return `/admin/kunden?${u.toString()}`;
  };

  return (
    <>
      <PageHeader eyebrow="Verwaltung" title="Kunden" />
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <input
          name="q"
          defaultValue={q}
          placeholder="Name, E-Mail oder Kartencode suchen …"
          className="h-12 min-w-0 flex-1 rounded-2xl border border-sand-300 bg-white px-4 text-[16px] focus:border-caramel-600 focus:ring-4 focus:ring-gold-400/25 focus:outline-none"
        />
        {filter !== "alle" && <input type="hidden" name="filter" value={filter} />}
        <button className="h-12 rounded-2xl bg-espresso-900 px-5 font-semibold text-cream-100">Suchen</button>
      </form>
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        {[
          ["alle", "Alle"],
          ["kunden", "Nur Kunden"],
          ["team", "Team"],
          ["gesperrt", "Gesperrt"],
        ].map(([key, label]) => (
          <Link
            key={key}
            href={`/admin/kunden?${new URLSearchParams({ ...(q && { q }), ...(key !== "alle" && { filter: key }) })}`}
            className={`rounded-full px-3.5 py-1.5 font-semibold ring-1 ${filter === key ? "bg-espresso-900 text-cream-100 ring-espresso-900" : "ring-sand-300 hover:bg-cream-200"}`}
          >
            {label}
          </Link>
        ))}
        <span className="ml-auto self-center text-coffee-800/60">{count ?? 0} Treffer</span>
      </div>

      <Card className="overflow-hidden p-0 sm:p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-cream-200/60 text-left text-xs text-coffee-800/70">
              <tr>
                <th className="px-5 py-3 font-semibold">Kunde</th>
                <th className="px-3 py-3 font-semibold">Karte</th>
                <th className="px-3 py-3 text-right font-semibold">Stempel</th>
                <th className="px-3 py-3 text-right font-semibold">Gesamt</th>
                <th className="px-3 py-3 font-semibold">Letzter Besuch</th>
                <th className="px-5 py-3 font-semibold">Seit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-300/50">
              {(data ?? []).map((p) => {
                const card = Array.isArray(p.loyalty_cards) ? p.loyalty_cards[0] : p.loyalty_cards;
                return (
                  <tr key={p.id} className="hover:bg-cream-200/40">
                    <td className="px-5 py-3">
                      <Link href={`/admin/kunden/${p.id}`} className="font-semibold hover:underline">
                        {p.full_name || "–"}
                      </Link>
                      <div className="text-xs text-coffee-800/60">{p.email}</div>
                      <div className="mt-1 flex gap-1">
                        {p.role !== "customer" && <Badge tone="dark">{ROLE_LABEL[p.role]}</Badge>}
                        {p.is_blocked && <Badge tone="danger">Gesperrt</Badge>}
                      </div>
                    </td>
                    <td className="px-3 py-3 font-mono text-xs">{card?.short_code}</td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums">{card?.stamps}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{card?.lifetime_stamps}</td>
                    <td className="px-3 py-3 text-coffee-800/70">{formatRelative(p.last_visit_at)}</td>
                    <td className="px-5 py-3 text-coffee-800/70">{formatDate(p.created_at)}</td>
                  </tr>
                );
              })}
              {(data ?? []).length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-coffee-800/60">
                    Keine Kunden gefunden.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {pages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3 text-sm">
          {page > 1 && <Link href={link({ seite: page - 1 })} className="rounded-full px-4 py-2 font-semibold ring-1 ring-sand-300">← Zurück</Link>}
          <span className="text-coffee-800/60">Seite {page} von {pages}</span>
          {page < pages && <Link href={link({ seite: page + 1 })} className="rounded-full px-4 py-2 font-semibold ring-1 ring-sand-300">Weiter →</Link>}
        </div>
      )}
    </>
  );
}
