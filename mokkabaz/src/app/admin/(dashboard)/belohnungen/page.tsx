import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/admin/page-header";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { Badge, Card, SectionTitle } from "@/components/ui/card";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/form";
import { saveRewardAction } from "@/lib/actions/admin";
import type { Reward } from "@/lib/types";

export const metadata = { title: "Admin · Belohnungen" };

function RewardFields({ reward, isPrimary }: { reward?: Reward; isPrimary?: boolean }) {
  const key = reward?.id ?? "new";
  return (
    <>
      {reward && <input type="hidden" name="id" value={reward.id} />}
      <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
        <Field label="Titel" htmlFor={`title-${key}`}>
          <Input id={`title-${key}`} name="title" defaultValue={reward?.title} required maxLength={80} placeholder="z. B. Heißgetränk gratis" />
        </Field>
        <Field label="Benötigte Stempel" htmlFor={`stamps-${key}`}>
          <Input id={`stamps-${key}`} name="stamps_required" type="number" min={1} max={50} defaultValue={reward?.stamps_required ?? 10} required />
        </Field>
      </div>
      <Field label="Beschreibung" htmlFor={`desc-${key}`}>
        <Textarea id={`desc-${key}`} name="description" defaultValue={reward?.description} maxLength={300} rows={2} />
      </Field>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <Checkbox id={`active-${key}`} name="active" defaultChecked={reward?.active ?? true}>
          Aktiv
        </Checkbox>
        <Checkbox id={`primary-${key}`} name="primary" defaultChecked={isPrimary}>
          Als Prämie der Stempelkarte verwenden
        </Checkbox>
      </div>
    </>
  );
}

export default async function RewardsPage() {
  const admin = createAdminClient();
  const [{ data: rewards }, { data: settings }, { data: counts }] = await Promise.all([
    admin.from("rewards").select("*").order("created_at").returns<Reward[]>(),
    admin.from("settings").select("primary_reward_id, birthday_reward_id").maybeSingle(),
    admin.from("customer_rewards").select("reward_id, status"),
  ]);
  const stats = new Map<string, { earned: number; redeemed: number }>();
  for (const c of counts ?? []) {
    if (!c.reward_id) continue;
    const s = stats.get(c.reward_id) ?? { earned: 0, redeemed: 0 };
    s.earned++;
    if (c.status === "redeemed") s.redeemed++;
    stats.set(c.reward_id, s);
  }
  const primary = rewards?.find((r) => r.id === settings?.primary_reward_id);
  // Kartenprämie zuerst, danach aktive vor inaktiven, alphabetisch
  rewards?.sort(
    (a, b) =>
      Number(b.id === settings?.primary_reward_id) - Number(a.id === settings?.primary_reward_id) ||
      Number(b.active) - Number(a.active) ||
      a.title.localeCompare(b.title, "de"),
  );

  return (
    <>
      <PageHeader eyebrow="Belohnungssystem" title="Belohnungen" />

      <Card className="mb-6 bg-espresso-900 text-cream-100 ring-0">
        <div className="text-[0.68rem] font-semibold tracking-[0.22em] text-gold-400 uppercase">Aktuelle Stempelkarte</div>
        {primary ? (
          <p className="mt-2 font-display text-2xl">
            {primary.stamps_required} Stempel = {primary.title}
          </p>
        ) : (
          <p className="mt-2 text-cream-100/80">Keine Kartenprämie festgelegt – Stempel werden gesammelt, aber keine Prämie freigeschaltet.</p>
        )}
        <p className="mt-2 text-sm text-cream-100/65">
          Änderungen gelten sofort für alle Karten. Wird die Stempelanzahl verringert, wird die Prämie beim nächsten Stempel
          automatisch freigeschaltet. Bereits verdiente Prämien bleiben unverändert.
        </p>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {(rewards ?? []).map((r) => {
          const s = stats.get(r.id) ?? { earned: 0, redeemed: 0 };
          return (
            <Card key={r.id}>
              <div className="mb-4 flex flex-wrap gap-2">
                {r.id === settings?.primary_reward_id && <Badge tone="dark">Stempelkarte</Badge>}
                {r.id === settings?.birthday_reward_id && <Badge tone="gold">Geburtstag</Badge>}
                {!r.active && <Badge>Inaktiv</Badge>}
                <span className="ml-auto text-xs text-coffee-800/60">
                  {s.earned} vergeben · {s.redeemed} eingelöst
                </span>
              </div>
              <ActionForm action={saveRewardAction}>
                <RewardFields reward={r} isPrimary={r.id === settings?.primary_reward_id} />
                <SubmitButton>Speichern</SubmitButton>
              </ActionForm>
            </Card>
          );
        })}
        <Card className="border-2 border-dashed border-sand-300 bg-transparent shadow-none ring-0">
          <SectionTitle title="Neue Prämie" eyebrow="Anlegen" />
          <ActionForm action={saveRewardAction} resetOnSuccess>
            <RewardFields />
            <SubmitButton>Prämie anlegen</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
