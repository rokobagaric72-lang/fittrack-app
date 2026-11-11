import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth";
import { profileNames } from "@/lib/data/admin";
import { PageHeader } from "@/components/admin/page-header";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { StampGrid } from "@/components/card/stamp-grid";
import { Badge, Card, EmptyState, SectionTitle } from "@/components/ui/card";

import { Input, Select } from "@/components/ui/form";
import {
  adjustStampsAction,
  cancelRewardAction,
  revokeWalletAction,
  grantRewardAction,
  setBlockedAction,
  setRoleAction,
} from "@/lib/actions/admin";
import { formatDate, formatDateTime, formatRelative } from "@/lib/format";
import { REWARD_SOURCE_LABEL, REWARD_STATUS_LABEL, ROLE_LABEL, STAMP_KIND_LABEL } from "@/lib/messages";
import type { CustomerReward, LoyaltyCard, Profile, Reward, StampTransaction } from "@/lib/types";

export const metadata = { title: "Admin · Kunde" };

export default async function CustomerDetailPage({ params }: PageProps<"/admin/kunden/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const session = await requireAdmin();
  const admin = createAdminClient();

  const [{ data: profile }, { data: card }, { data: history }, { data: rewards }, { data: catalog }, { data: settings }] =
    await Promise.all([
      admin.from("profiles").select("*").eq("id", id).maybeSingle<Profile>(),
      admin.from("loyalty_cards").select("*").eq("customer_id", id).maybeSingle<LoyaltyCard>(),
      admin.from("stamp_transactions").select("*").eq("customer_id", id).order("created_at", { ascending: false }).limit(200).returns<StampTransaction[]>(),
      admin.from("customer_rewards").select("*").eq("customer_id", id).order("earned_at", { ascending: false }).returns<CustomerReward[]>(),
      admin.from("rewards").select("*").eq("active", true).order("title").returns<Reward[]>(),
      admin.from("settings").select("primary_reward_id").maybeSingle(),
    ]);
  if (!profile || !card) notFound();

  const required = catalog?.find((r) => r.id === settings?.primary_reward_id)?.stamps_required ?? 10;
  const names = await profileNames([profile.referred_by, ...(history ?? []).map((h) => h.actor_id), ...(rewards ?? []).map((r) => (r as CustomerReward & { redeemed_by?: string }).redeemed_by ?? null)]);
  const isSelf = session.userId === profile.id;

  return (
    <>
      <Link href="/admin/kunden" className="mb-4 inline-block text-sm font-semibold text-coffee-800/70 hover:underline">
        ← Alle Kunden
      </Link>
      <PageHeader eyebrow={`Karte ${card.short_code}`} title={profile.full_name || profile.email}>
        <div className="flex flex-wrap gap-2">
          <Badge tone={profile.role === "customer" ? "neutral" : "dark"}>{ROLE_LABEL[profile.role]}</Badge>
          {profile.is_blocked && <Badge tone="danger">Gesperrt</Badge>}
          {profile.marketing_consent && <Badge tone="moss">Newsletter</Badge>}
          {profile.push_consent && <Badge tone="moss">Push</Badge>}
        </div>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div className="w-full max-w-sm">
                <StampGrid stamps={card.stamps} required={required} tone="light" size="sm" />
              </div>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                <dt className="text-coffee-800/60">Aktuell</dt>
                <dd className="font-semibold tabular-nums">{card.stamps} / {required}</dd>
                <dt className="text-coffee-800/60">Gesamt</dt>
                <dd className="font-semibold tabular-nums">{card.lifetime_stamps}</dd>
                <dt className="text-coffee-800/60">Prämien</dt>
                <dd className="font-semibold tabular-nums">{card.rewards_earned} / {card.rewards_redeemed} eingelöst</dd>
                <dt className="text-coffee-800/60">Letzter Besuch</dt>
                <dd className="font-semibold">{formatRelative(profile.last_visit_at)}</dd>
              </dl>
            </div>
          </Card>

          <Card>
            <SectionTitle eyebrow="Prämien" title="Gutscheine & Prämien" />
            {rewards && rewards.length > 0 ? (
              <div className="divide-y divide-sand-300/60">
                {rewards.map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="font-semibold">{r.title}</div>
                      <div className="text-xs text-coffee-800/60">
                        {REWARD_SOURCE_LABEL[r.source]} · {formatDate(r.earned_at)}
                        {r.expires_at && ` · gültig bis ${formatDate(r.expires_at)}`}
                        {r.redeemed_at && ` · eingelöst ${formatDateTime(r.redeemed_at)}`}
                        {r.note && ` · ${r.note}`}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={r.status === "available" ? "gold" : r.status === "redeemed" ? "success" : "neutral"}>
                        {REWARD_STATUS_LABEL[r.status]}
                      </Badge>
                      {r.status === "available" && (
                        <ActionForm action={cancelRewardAction} confirm="Prämie wirklich stornieren?" className="space-y-0">
                          <input type="hidden" name="customerRewardId" value={r.id} />
                          <input type="hidden" name="customerId" value={profile.id} />
                          <input type="hidden" name="reason" value="Storniert durch Admin" />
                          <button className="text-xs font-semibold text-danger-600 hover:underline">Stornieren</button>
                        </ActionForm>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState title="Keine Prämien" />
            )}
          </Card>

          <Card>
            <SectionTitle eyebrow="Ledger" title="Stempelhistorie" />
            <div className="max-h-[480px] divide-y divide-sand-300/60 overflow-y-auto">
              {(history ?? []).map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <div className="font-semibold">{STAMP_KIND_LABEL[t.kind]}</div>
                    <div className="truncate text-xs text-coffee-800/60">
                      {formatDateTime(t.created_at)}
                      {t.actor_id && ` · ${names.get(t.actor_id) ?? "Mitarbeiter"}`}
                      {t.note && ` · ${t.note}`}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 tabular-nums">
                    <span className="text-xs text-coffee-800/55">Stand {t.balance_after}</span>
                    <span className={`w-8 text-right font-semibold ${t.delta > 0 ? "text-success-600" : "text-coffee-800/60"}`}>
                      {t.delta > 0 ? `+${t.delta}` : t.delta}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <SectionTitle title="Stempel korrigieren" />
            <ActionForm action={adjustStampsAction} resetOnSuccess>
                                <input type="hidden" name="customerId" value={profile.id} />
                  <div className="flex gap-2">
                    <Input name="delta" type="number" min={-50} max={50} defaultValue={1} className="w-24" aria-label="Anzahl (negativ = entfernen)" />
                    <Input name="reason" placeholder="Begründung (Pflicht)" required minLength={3} />
                  </div>
                  <p className="text-xs text-coffee-800/60">Positive Zahl = gutschreiben, negative = entfernen. Wird protokolliert.</p>
                  <SubmitButton>Buchen</SubmitButton>
            </ActionForm>
          </Card>

          <Card>
            <SectionTitle title="Gutschein vergeben" />
            <ActionForm action={grantRewardAction} resetOnSuccess>
                                <input type="hidden" name="customerId" value={profile.id} />
                  <Select name="rewardId" required defaultValue="">
                    <option value="" disabled>Prämie wählen …</option>
                    {(catalog ?? []).map((r) => (
                      <option key={r.id} value={r.id}>{r.title}</option>
                    ))}
                  </Select>
                  <Input name="note" placeholder="Notiz (optional)" />
                  <SubmitButton>Vergeben</SubmitButton>
            </ActionForm>
          </Card>

          <Card>
            <SectionTitle title="Konto" />
            <dl className="mb-4 space-y-1.5 text-sm">
              <div><dt className="inline text-coffee-800/60">E-Mail: </dt><dd className="inline break-all">{profile.email}</dd></div>
              <div><dt className="inline text-coffee-800/60">Registriert: </dt><dd className="inline">{formatDate(profile.created_at)}</dd></div>
              <div><dt className="inline text-coffee-800/60">Geburtstag: </dt><dd className="inline">{profile.birthday ? formatDate(profile.birthday) : "–"}</dd></div>
              <div><dt className="inline text-coffee-800/60">Empfehlungscode: </dt><dd className="inline font-mono">{profile.referral_code}</dd></div>
              {profile.referred_by && (
                <div><dt className="inline text-coffee-800/60">Geworben von: </dt><dd className="inline"><Link className="underline" href={`/admin/kunden/${profile.referred_by}`}>{names.get(profile.referred_by) ?? "–"}</Link></dd></div>
              )}
              {profile.is_blocked && (
                <div className="text-danger-600"><dt className="inline">Sperrgrund: </dt><dd className="inline">{profile.blocked_reason ?? "–"} ({formatDate(profile.blocked_at)})</dd></div>
              )}
            </dl>
            {isSelf ? (
              <p className="text-sm text-coffee-800/60">Das ist Ihr eigenes Konto.</p>
            ) : (
              <div className="space-y-4">
                <ActionForm action={setBlockedAction} confirm={profile.is_blocked ? undefined : "Konto wirklich sperren? Der Kunde kann dann keine Stempel mehr sammeln."}>
                                        <input type="hidden" name="userId" value={profile.id} />
                      <input type="hidden" name="blocked" value={profile.is_blocked ? "false" : "true"} />
                      {!profile.is_blocked && <Input name="reason" placeholder="Sperrgrund (intern)" />}
                      <SubmitButton variant={profile.is_blocked ? "secondary" : "danger"} >
                        {profile.is_blocked ? "Entsperren" : "Konto sperren"}
                      </SubmitButton>
                </ActionForm>
                <ActionForm action={revokeWalletAction} confirm="Wallet-Pass widerrufen? Der bisherige Barcode im Apple Wallet wird ungültig (z. B. bei verlorenem Handy).">
                  <input type="hidden" name="customerId" value={profile.id} />
                  <SubmitButton variant="secondary">Wallet-Pass widerrufen</SubmitButton>
                </ActionForm>
                <ActionForm action={setRoleAction} confirm="Rolle wirklich ändern?">
                                        <input type="hidden" name="userId" value={profile.id} />
                      <div className="flex gap-2">
                        <Select name="role" defaultValue={profile.role} aria-label="Rolle">
                          <option value="customer">Kunde</option>
                          <option value="staff">Mitarbeiter</option>
                          <option value="admin">Administrator</option>
                        </Select>
                        <SubmitButton variant="secondary" className="h-12">Ändern</SubmitButton>
                      </div>
                </ActionForm>
              </div>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
