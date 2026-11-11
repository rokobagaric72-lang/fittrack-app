import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { Promotion, Settings } from '../types/loyalty';
import { Alert, Button, Field, Panel, SectionTitle, Spinner } from '../ui/ui';
import type { AdminCtx } from './AdminApp';

const toLocalInput = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16) : '');
const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null);

export function Campaign({ ctx }: { ctx: AdminCtx }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    void ctx.run(() => api<{ settings: Settings }>('/api/admin/settings', { staff: true })).then((r) => (r.ok ? setSettings(r.value.settings) : setMessage({ tone: 'error', text: r.message })));
  }, [ctx]);

  if (!settings) return message ? <Alert>{message.text}</Alert> : <Spinner />;

  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => setSettings({ ...settings, [key]: value });
  const num = (key: 'stampsPerReward' | 'welcomeStamps' | 'maxStampsPerVisit' | 'duplicateWindowSeconds' | 'voidWindowMinutes') => ({
    type: 'number' as const,
    inputMode: 'numeric' as const,
    value: String(settings[key]),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(key, Number.parseInt(e.target.value, 10) || 0),
  });
  const setPromo = (i: number, patch: Partial<Promotion>) => set('promotions', settings.promotions.map((p, j) => (j === i ? { ...p, ...patch } : p)));

  const save = async () => {
    setSaving(true);
    setMessage(null);
    const r = await ctx.run(() => api<{ settings: Settings; changed: string[] }>('/api/admin/settings', { method: 'PUT', staff: true, body: { settings } }));
    setSaving(false);
    if (r.ok) {
      setSettings(r.value.settings);
      setMessage({ tone: 'success', text: r.value.changed.length ? 'Gespeichert. Die Änderungen sind sofort aktiv.' : 'Keine Änderungen.' });
    } else setMessage({ tone: 'error', text: r.message });
  };

  return (
    <div className="mx-auto max-w-[760px] space-y-6">
      <div>
        <h1 className="font-display text-[30px] font-bold text-plum-900">Kampagne</h1>
        <p className="mt-1 text-[14.5px] text-plum-700/70">Alle Regeln des Treueprogramms – ohne Codeänderung. Jede Änderung wird im Protokoll festgehalten.</p>
      </div>

      <section>
        <SectionTitle>Belohnung</SectionTitle>
        <Panel className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="Titel" value={settings.reward.title} maxLength={80} onChange={(e) => set('reward', { ...settings.reward, title: e.target.value })} className="sm:col-span-2" />
          <Field label="Beschreibung" value={settings.reward.description} maxLength={200} onChange={(e) => set('reward', { ...settings.reward, description: e.target.value })} className="sm:col-span-2" />
          <Field
            label="Produktfoto (optional)"
            placeholder="https://… oder /bowl.jpg"
            value={settings.reward.imageUrl ?? ''}
            onChange={(e) => set('reward', { ...settings.reward, imageUrl: e.target.value || null })}
            hint="Ohne Foto wird die Bowl-Illustration gezeigt."
            className="sm:col-span-2"
          />
        </Panel>
      </section>

      <section>
        <SectionTitle>Regeln</SectionTitle>
        <Panel className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="Stempel bis zur Belohnung" min={3} max={30} {...num('stampsPerReward')} hint="Gilt für neue Karten und ab der nächsten Runde." />
          <Field label="Willkommensstempel" min={0} max={settings.stampsPerReward - 1} {...num('welcomeStamps')} hint="Stempel, die neue Karten geschenkt bekommen (0 = aus)." />
          <Field label="Max. Stempel pro Besuch" min={1} max={10} {...num('maxStampsPerVisit')} />
          <Field label="Doppel-Scan-Schutz (Sekunden)" min={0} max={3600} {...num('duplicateWindowSeconds')} hint="Innerhalb dieser Zeit muss ein zweiter Stempel bestätigt werden." />
          <Field label="Storno-Fenster für das Team (Minuten)" min={0} max={1440} {...num('voidWindowMinutes')} />
        </Panel>
      </section>

      <section>
        <SectionTitle
          action={
            <Button size="sm" onClick={() => set('promotions', [...settings.promotions, { name: 'Double Stamp Day', multiplier: 2, startsAt: null, endsAt: null, active: false }])}>
              <Plus className="h-4 w-4" aria-hidden /> Aktion
            </Button>
          }
        >
          Aktionen
        </SectionTitle>
        {settings.promotions.length === 0 && <Panel className="p-5 text-[14px] text-plum-700/65">Keine Aktionen. Beispiel: „Double Stamp Day“ – doppelte Stempel in einem Zeitraum.</Panel>}
        <div className="space-y-3">
          {settings.promotions.map((p, i) => (
            <Panel key={p.id ?? `new-${i}`} className="grid gap-4 p-5 sm:grid-cols-2">
              <Field label="Name" value={p.name} maxLength={60} onChange={(e) => setPromo(i, { name: e.target.value })} />
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-medium text-plum-800">Stempel pro Bowl</span>
                <select value={p.multiplier} onChange={(e) => setPromo(i, { multiplier: Number(e.target.value) })} className="h-12 w-full rounded-control border-0 bg-white px-3 text-[15px] shadow-[inset_0_0_0_1px_rgba(26,16,36,0.12)]">
                  <option value={2}>doppelt (×2)</option>
                  <option value={3}>dreifach (×3)</option>
                </select>
              </label>
              <Field label="Beginn" type="datetime-local" value={toLocalInput(p.startsAt)} onChange={(e) => setPromo(i, { startsAt: fromLocalInput(e.target.value) })} />
              <Field label="Ende" type="datetime-local" value={toLocalInput(p.endsAt)} onChange={(e) => setPromo(i, { endsAt: fromLocalInput(e.target.value) })} />
              <div className="flex items-center justify-between gap-3 sm:col-span-2">
                <label className="inline-flex min-h-[44px] items-center gap-2.5 text-[14.5px] font-medium">
                  <input type="checkbox" checked={p.active} onChange={(e) => setPromo(i, { active: e.target.checked })} className="h-5 w-5 accent-plum-500" />
                  Aktiv
                </label>
                <Button size="sm" variant="danger" onClick={() => set('promotions', settings.promotions.filter((_, j) => j !== i))}>
                  <Trash2 className="h-4 w-4" aria-hidden /> Entfernen
                </Button>
              </div>
            </Panel>
          ))}
        </div>
      </section>

      {message && <Alert tone={message.tone === 'success' ? 'success' : 'error'}>{message.text}</Alert>}
      <div className="sticky bottom-4">
        <Button variant="dark" size="lg" block loading={saving} onClick={save}>
          Änderungen speichern
        </Button>
      </div>
    </div>
  );
}
