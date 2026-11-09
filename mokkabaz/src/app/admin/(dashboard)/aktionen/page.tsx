import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/admin/page-header";
import { ActionForm, SubmitButton } from "@/components/admin/action-form";
import { Badge, Card, SectionTitle } from "@/components/ui/card";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/form";
import { deletePromotionAction, savePromotionAction } from "@/lib/actions/admin";
import { formatDate, toBerlinYmd } from "@/lib/format";
import type { Promotion } from "@/lib/types";

export const metadata = { title: "Admin · Aktionen" };

const DAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const ORDER = [1, 2, 3, 4, 5, 6, 0];

function PromotionFields({ p }: { p?: Promotion }) {
  const key = p?.id ?? "new";
  const today = toBerlinYmd(new Date());
  return (
    <>
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
        <Field label="Titel" htmlFor={`t-${key}`}>
          <Input id={`t-${key}`} name="title" defaultValue={p?.title} required placeholder="z. B. Doppelstempel-Dienstag" />
        </Field>
        <Field label="Bonusstempel" htmlFor={`b-${key}`}>
          <Input id={`b-${key}`} name="bonus_stamps" type="number" min={1} max={10} defaultValue={p?.bonus_stamps ?? 1} required />
        </Field>
      </div>
      <Field label="Beschreibung (für Kunden sichtbar)" htmlFor={`d-${key}`}>
        <Textarea id={`d-${key}`} name="description" defaultValue={p?.description} rows={2} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Von" htmlFor={`s-${key}`}>
          <Input id={`s-${key}`} name="starts_at" type="date" defaultValue={p ? toBerlinYmd(p.starts_at) : today} required />
        </Field>
        <Field label="Bis" htmlFor={`e-${key}`}>
          <Input id={`e-${key}`} name="ends_at" type="date" defaultValue={p ? toBerlinYmd(p.ends_at) : undefined} required />
        </Field>
      </div>
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold text-coffee-800">Wochentage (leer = jeden Tag)</legend>
        <div className="flex flex-wrap gap-1.5">
          {ORDER.map((d) => (
            <label key={d} className="cursor-pointer">
              <input type="checkbox" name="weekdays" value={d} defaultChecked={p?.weekdays?.includes(d)} className="peer sr-only" />
              <span className="inline-flex h-9 w-11 items-center justify-center rounded-xl text-sm font-semibold ring-1 ring-sand-300 peer-checked:bg-espresso-900 peer-checked:text-cream-100 peer-focus-visible:ring-2 peer-focus-visible:ring-caramel-600">
                {DAYS[d]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <Checkbox id={`a-${key}`} name="active" defaultChecked={p?.active ?? true}>
        Aktiv
      </Checkbox>
    </>
  );
}

function promotionStatus(p: Promotion) {
  const now = Date.now();
  return {
    running: p.active && new Date(p.starts_at).getTime() <= now && new Date(p.ends_at).getTime() > now,
    ended: new Date(p.ends_at).getTime() <= now,
  };
}

export default async function PromotionsPage() {
  const { data: promotions } = await createAdminClient().from("promotions").select("*").order("starts_at", { ascending: false }).returns<Promotion[]>();
  return (
    <>
      <PageHeader eyebrow="Marketing" title="Aktionen & Bonusstempel" />
      <p className="-mt-4 mb-6 max-w-2xl text-sm text-coffee-800/75">
        Während einer laufenden Aktion erhalten Kunden bei jedem Besuch automatisch zusätzliche Stempel – einmal pro Besuch,
        unabhängig von der Anzahl gekaufter Artikel.
      </p>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-2 border-dashed border-sand-300 bg-transparent shadow-none ring-0">
          <SectionTitle eyebrow="Anlegen" title="Neue Aktion" />
          <ActionForm action={savePromotionAction} resetOnSuccess>
            <PromotionFields />
            <SubmitButton>Aktion anlegen</SubmitButton>
          </ActionForm>
        </Card>
        {(promotions ?? []).map((p) => {
          const { running, ended } = promotionStatus(p);
          return (
            <Card key={p.id}>
              <div className="mb-4 flex items-center gap-2">
                {running ? <Badge tone="success">Läuft</Badge> : ended ? <Badge>Beendet</Badge> : p.active ? <Badge tone="gold">Geplant</Badge> : <Badge>Inaktiv</Badge>}
                <span className="text-xs text-coffee-800/60">
                  {formatDate(p.starts_at)} – {formatDate(p.ends_at)}
                </span>
              </div>
              <ActionForm action={savePromotionAction}>
                <PromotionFields p={p} />
                <SubmitButton>Speichern</SubmitButton>
              </ActionForm>
              <ActionForm action={deletePromotionAction} confirm="Aktion wirklich löschen?" className="mt-3">
                <input type="hidden" name="id" value={p.id} />
                <SubmitButton variant="ghost" className="text-danger-600">Löschen</SubmitButton>
              </ActionForm>
            </Card>
          );
        })}
      </div>
    </>
  );
}
