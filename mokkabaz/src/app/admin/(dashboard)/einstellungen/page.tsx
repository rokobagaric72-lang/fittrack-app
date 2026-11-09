import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/admin/page-header";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { Card, SectionTitle } from "@/components/ui/card";
import { Checkbox, Field, Input, Select } from "@/components/ui/form";
import { saveSettingsAction } from "@/lib/actions/admin";
import type { Reward, Settings } from "@/lib/types";

export const metadata = { title: "Admin · Einstellungen" };

export default async function SettingsPage() {
  const admin = createAdminClient();
  const [{ data: s }, { data: rewards }] = await Promise.all([
    admin.from("settings").select("*").maybeSingle<Settings>(),
    admin.from("rewards").select("*").eq("active", true).order("title").returns<Reward[]>(),
  ]);
  if (!s) return <p>Einstellungen fehlen – bitte Migrationen ausführen.</p>;

  return (
    <>
      <PageHeader eyebrow="Programm" title="Einstellungen" />
      <ActionForm action={saveSettingsAction} className="max-w-3xl space-y-6">
        <Card className="space-y-4">
          <SectionTitle eyebrow="Stempelkarte" title="Stempelvergabe" />
          <p className="text-sm text-coffee-800/75">
            Die Anzahl der benötigten Stempel und die Kartenprämie legen Sie unter{" "}
            <Link href="/admin/belohnungen" className="font-semibold underline">Belohnungen</Link> fest.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Sperrzeit zwischen zwei Scans (Minuten)" htmlFor="cd" hint="Schützt vor versehentlicher Doppelvergabe. 0 = aus.">
              <Input id="cd" name="scan_cooldown_minutes" type="number" min={0} max={1440} step={0.5} defaultValue={s.scan_cooldown_seconds / 60} />
            </Field>
            <Field label="Max. Stempel pro Scan" htmlFor="mx" hint="z. B. bei mehreren Getränken auf einmal.">
              <Input id="mx" name="max_stamps_per_scan" type="number" min={1} max={20} defaultValue={s.max_stamps_per_scan} />
            </Field>
            <Field label="Gültigkeit von Prämien (Tage)" htmlFor="vd" hint="Leer = unbegrenzt gültig.">
              <Input id="vd" name="reward_validity_days" type="number" min={1} max={3650} defaultValue={s.reward_validity_days ?? ""} />
            </Field>
            <Field label="Willkommensstempel bei Registrierung" htmlFor="wb">
              <Input id="wb" name="welcome_bonus_stamps" type="number" min={0} max={10} defaultValue={s.welcome_bonus_stamps} />
            </Field>
          </div>
        </Card>

        <Card className="space-y-4">
          <SectionTitle eyebrow="Wachstum" title="Empfehlungsprogramm" />
          <Checkbox id="re" name="referral_enabled" defaultChecked={s.referral_enabled}>
            Empfehlungsprogramm aktiv
          </Checkbox>
          <Field label="Bonusstempel für beide (beim ersten Besuch des Neukunden)" htmlFor="rb">
            <Input id="rb" name="referral_bonus_stamps" type="number" min={0} max={10} defaultValue={s.referral_bonus_stamps} className="max-w-32" />
          </Field>
        </Card>

        <Card className="space-y-4">
          <SectionTitle eyebrow="Automatisch" title="Geburtstagsangebot" />
          <Checkbox id="be" name="birthday_enabled" defaultChecked={s.birthday_enabled}>
            Kunden erhalten am Geburtstag automatisch eine Prämie (30 Tage gültig)
          </Checkbox>
          <Field label="Geburtstagsprämie" htmlFor="br">
            <Select id="br" name="birthday_reward_id" defaultValue={s.birthday_reward_id ?? ""}>
              <option value="">– keine –</option>
              {(rewards ?? []).map((r) => (
                <option key={r.id} value={r.id}>{r.title}</option>
              ))}
            </Select>
          </Field>
          <p className="text-xs text-coffee-800/60">Läuft täglich über den Cron-Endpunkt /api/cron/birthday (siehe README).</p>
        </Card>

        <SubmitButton size="md">Einstellungen speichern</SubmitButton>
      </ActionForm>
    </>
  );
}
