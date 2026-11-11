import type { Metadata } from "next";
import { requireCustomer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Badge, Card, EmptyState, SectionTitle } from "@/components/ui/card";
import { ProfileForm } from "@/components/customer/profile-form";
import { PushToggle } from "@/components/customer/push-toggle";
import { DeleteAccount } from "@/components/customer/delete-account";
import { LogoutButton } from "@/components/ui/logout-button";
import { formatDate, formatDateTime } from "@/lib/format";
import { REWARD_SOURCE_LABEL, REWARD_STATUS_LABEL, STAMP_KIND_LABEL } from "@/lib/messages";
import { publicEnv } from "@/lib/env";
import type { CustomerReward, LoyaltyCard, StampTransaction } from "@/lib/types";

export const metadata: Metadata = { title: "Mein Profil" };

export default async function ProfilePage() {
  const session = await requireCustomer();
  const supabase = await createClient();
  const [{ data: card }, { data: history }, { data: rewards }] = await Promise.all([
    supabase.from("loyalty_cards").select("*").eq("customer_id", session.userId).maybeSingle<LoyaltyCard>(),
    supabase
      .from("stamp_transactions")
      .select("*")
      .eq("customer_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(100)
      .returns<StampTransaction[]>(),
    supabase
      .from("customer_rewards")
      .select("*")
      .eq("customer_id", session.userId)
      .order("earned_at", { ascending: false })
      .returns<CustomerReward[]>(),
  ]);
  const p = session.profile;

  return (
    <div className="space-y-10">
      <div>
        <p className="text-sm text-coffee-800/70">Mitglied seit {formatDate(p.created_at)}</p>
        <h1 className="font-display text-4xl font-semibold">Mein Profil</h1>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Stempel gesamt", value: card?.lifetime_stamps ?? 0 },
          { label: "Prämien", value: card?.rewards_earned ?? 0 },
          { label: "Eingelöst", value: card?.rewards_redeemed ?? 0 },
        ].map((s) => (
          <div key={s.label} className="rounded-3xl bg-cream-50 p-4 text-center shadow-soft ring-1 ring-sand-300/60">
            <div className="font-display text-3xl font-semibold tabular-nums">{s.value}</div>
            <div className="mt-0.5 text-[0.7rem] font-semibold text-coffee-800/60">{s.label}</div>
          </div>
        ))}
      </div>

      <section>
        <SectionTitle eyebrow="Persönliche Daten" title="Angaben" />
        <Card>
          <ProfileForm
            fullName={p.full_name}
            email={session.email}
            birthday={p.birthday}
            marketing={p.marketing_consent}
          />
        </Card>
      </section>

      <section>
        <SectionTitle eyebrow="Benachrichtigungen" title="Push-Mitteilungen" />
        <Card>
          <PushToggle vapidKey={publicEnv.vapidPublicKey} consent={p.push_consent} />
        </Card>
      </section>

      <section id="praemien">
        <SectionTitle eyebrow="Ihre Prämien" title="Prämienhistorie" />
        {rewards && rewards.length > 0 ? (
          <Card className="divide-y divide-sand-300/60 p-0 sm:p-0">
            {rewards.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <div className="truncate font-semibold">{r.title}</div>
                  <div className="text-xs text-coffee-800/60">
                    {REWARD_SOURCE_LABEL[r.source]} · erhalten {formatDate(r.earned_at)}
                    {r.redeemed_at && ` · eingelöst ${formatDate(r.redeemed_at)}`}
                  </div>
                </div>
                <Badge tone={r.status === "available" ? "gold" : r.status === "redeemed" ? "success" : "neutral"}>
                  {REWARD_STATUS_LABEL[r.status]}
                </Badge>
              </div>
            ))}
          </Card>
        ) : (
          <EmptyState title="Noch keine Prämien" text="Sammeln Sie Stempel – Ihre erste Prämie ist nicht weit." />
        )}
      </section>

      <section id="historie">
        <SectionTitle eyebrow="Alle Buchungen" title="Stempelhistorie" />
        {history && history.length > 0 ? (
          <Card className="divide-y divide-sand-300/60 p-0 sm:p-0">
            {history.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0">
                  <div className="text-sm font-semibold">{STAMP_KIND_LABEL[t.kind] ?? t.kind}</div>
                  <div className="truncate text-xs text-coffee-800/60">
                    {formatDateTime(t.created_at)}
                    {t.note && ` · ${t.note}`}
                  </div>
                </div>
                <div className={`font-display text-xl font-semibold tabular-nums ${t.delta > 0 ? "text-success-600" : "text-coffee-800/60"}`}>
                  {t.delta > 0 ? `+${t.delta}` : t.delta}
                </div>
              </div>
            ))}
          </Card>
        ) : (
          <EmptyState title="Noch keine Stempel" text="Zeigen Sie beim nächsten Besuch Ihren QR-Code." />
        )}
      </section>

      <section>
        <SectionTitle eyebrow="Datenschutz" title="Ihre Daten" />
        <Card className="space-y-5">
          <div>
            <div className="font-semibold">Datenauskunft</div>
            <p className="mt-1 text-sm text-coffee-800/75">Laden Sie alle bei uns gespeicherten Daten als Datei herunter (Art. 15 & 20 DSGVO).</p>
            <a href="/api/me/export" className="mt-3 inline-flex h-10 items-center rounded-full bg-cream-200 px-4 text-sm font-semibold ring-1 ring-sand-300 hover:bg-sand-300/60">
              Daten exportieren (JSON)
            </a>
          </div>
          {p.role === "customer" && <DeleteAccount />}
        </Card>
      </section>

      <div className="flex justify-center">
        <LogoutButton next="/anmelden" className="text-coffee-800" />
      </div>
    </div>
  );
}
