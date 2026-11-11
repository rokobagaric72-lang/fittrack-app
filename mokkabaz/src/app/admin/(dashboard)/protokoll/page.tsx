import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { profileNames } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/page-header";
import { Badge, Card } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";
import type { AuditEntry } from "@/lib/types";

export const metadata = { title: "Admin · Audit-Log" };

const ACTION_LABEL: Record<string, string> = {
  "customer.registered": "Kunde registriert",
  "customer.deleted_self": "Kunde hat Konto gelöscht",
  "scan.opened": "Karte gescannt",
  "scan.unknown_card": "Unbekannte Karte gescannt",
  "scan.replay_rejected": "Replay abgewehrt",
  "scan.rejected_bad_signature": "Manipulierter QR-Code",
  "scan.rejected_expired": "Abgelaufener QR-Code",
  "scan.rejected_malformed": "Ungültiger QR-Code",
  "stamp.awarded": "Stempel vergeben",
  "stamp.rejected_cooldown": "Stempel abgelehnt (Sperrzeit)",
  "stamp.rejected_blocked": "Stempel abgelehnt (gesperrt)",
  "stamp.manual_adjust": "Manuelle Korrektur",
  "reward.redeemed": "Prämie eingelöst",
  "reward.redeem_rejected": "Einlösung abgelehnt",
  "reward.granted": "Gutschein vergeben",
  "reward.cancelled": "Prämie storniert",
  "reward.created": "Prämie angelegt",
  "reward.updated": "Prämie geändert",
  "reward.birthday_batch": "Geburtstagsprämien vergeben",
  "promotion.created": "Aktion angelegt",
  "promotion.updated": "Aktion geändert",
  "promotion.deleted": "Aktion gelöscht",
  "settings.updated": "Einstellungen geändert",
  "user.blocked": "Konto gesperrt",
  "user.unblocked": "Konto entsperrt",
  "user.role_changed": "Rolle geändert",
  "staff.created": "Teamzugang angelegt",
  "staff.password_reset": "Passwort gesetzt",
  "consent.push_granted": "Push-Einwilligung erteilt",
  "consent.push_revoked": "Push-Einwilligung widerrufen",
  "consent.marketing_granted": "Newsletter-Einwilligung erteilt",
  "consent.marketing_revoked": "Newsletter-Einwilligung widerrufen",
  "system.seeded": "Testdaten eingespielt",
  "wallet.pass_downloaded": "Wallet-Pass geladen",
  "wallet.revoked": "Wallet-Pass widerrufen",
  "scan.rejected_wallet_revoked": "Widerrufener Wallet-Pass",
  "scan.rejected_wallet_bad_signature": "Manipulierter Wallet-Pass",
  "scan.rejected_wallet_malformed": "Ungültiger Wallet-Pass",
};

const SECURITY = new Set(["scan.replay_rejected", "scan.rejected_bad_signature", "scan.rejected_wallet_revoked", "scan.rejected_wallet_bad_signature", "scan.unknown_card", "reward.redeem_rejected", "stamp.rejected_blocked"]);
const PAGE = 50;

export default async function AuditPage({ searchParams }: PageProps<"/admin/protokoll">) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.seite) || 1);
  const onlySecurity = sp.filter === "sicherheit";
  let q = createAdminClient().from("audit_log").select("*", { count: "exact" });
  if (onlySecurity) q = q.in("action", [...SECURITY, "stamp.rejected_cooldown", "scan.rejected_expired", "scan.rejected_malformed"]);
  const { data, count } = await q.order("id", { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1).returns<AuditEntry[]>();
  const names = await profileNames((data ?? []).flatMap((e) => [e.actor_id, e.target_type === "profile" ? e.target_id : null]));
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));

  return (
    <>
      <PageHeader eyebrow="Nachvollziehbarkeit" title="Audit-Log">
        <div className="flex gap-2 text-sm">
          <Link href="/admin/protokoll" className={`rounded-full px-3.5 py-1.5 font-semibold ring-1 ${!onlySecurity ? "bg-espresso-900 text-cream-100 ring-espresso-900" : "ring-sand-300"}`}>Alle</Link>
          <Link href="/admin/protokoll?filter=sicherheit" className={`rounded-full px-3.5 py-1.5 font-semibold ring-1 ${onlySecurity ? "bg-espresso-900 text-cream-100 ring-espresso-900" : "ring-sand-300"}`}>Sicherheit</Link>
        </div>
      </PageHeader>
      <p className="-mt-4 mb-6 text-sm text-coffee-800/70">
        Unveränderliches Protokoll aller sicherheitsrelevanten Vorgänge. Einträge können technisch weder geändert noch gelöscht werden.
      </p>
      <Card className="overflow-hidden p-0 sm:p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-cream-200/60 text-left text-xs text-coffee-800/70">
              <tr>
                <th className="px-5 py-3 font-semibold">Zeit</th>
                <th className="px-3 py-3 font-semibold">Aktion</th>
                <th className="px-3 py-3 font-semibold">Ausgeführt von</th>
                <th className="px-3 py-3 font-semibold">Details</th>
                <th className="px-5 py-3 font-semibold">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-300/50 align-top">
              {(data ?? []).map((e) => (
                <tr key={e.id}>
                  <td className="px-5 py-2.5 whitespace-nowrap text-coffee-800/70">{formatDateTime(e.created_at)}</td>
                  <td className="px-3 py-2.5">
                    <span className="font-semibold">{ACTION_LABEL[e.action] ?? e.action}</span>
                    {SECURITY.has(e.action) && <Badge tone="danger" className="ml-2">Sicherheit</Badge>}
                    {e.target_type === "profile" && e.target_id && names.get(e.target_id) && (
                      <div className="text-xs text-coffee-800/60">
                        → <Link href={`/admin/kunden/${e.target_id}`} className="underline">{names.get(e.target_id)}</Link>
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    {e.actor_id ? names.get(e.actor_id) ?? "gelöscht" : "System"}
                    {e.actor_role && <div className="text-xs text-coffee-800/55">{e.actor_role}</div>}
                  </td>
                  <td className="max-w-xs px-3 py-2.5">
                    <code className="block truncate text-xs text-coffee-800/70" title={JSON.stringify(e.details)}>
                      {Object.keys(e.details ?? {}).length ? JSON.stringify(e.details) : "–"}
                    </code>
                  </td>
                  <td className="px-5 py-2.5 font-mono text-xs text-coffee-800/60">{e.ip ?? "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {pages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3 text-sm">
          {page > 1 && <Link className="rounded-full px-4 py-2 font-semibold ring-1 ring-sand-300" href={`/admin/protokoll?seite=${page - 1}${onlySecurity ? "&filter=sicherheit" : ""}`}>← Neuer</Link>}
          <span className="text-coffee-800/60">Seite {page} von {pages}</span>
          {page < pages && <Link className="rounded-full px-4 py-2 font-semibold ring-1 ring-sand-300" href={`/admin/protokoll?seite=${page + 1}${onlySecurity ? "&filter=sicherheit" : ""}`}>Älter →</Link>}
        </div>
      )}
    </>
  );
}
