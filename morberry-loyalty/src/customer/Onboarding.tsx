import { useState } from 'react';
import { AcaiBowl } from '../components/AcaiBowl';
import { errorMessage } from '../lib/errors';
import type { PublicConfig } from '../types/loyalty';

/** First visit: an explicit, data-minimal registration instead of silently creating cards for every visitor. */
export function Onboarding({ config, onCreate }: { config: PublicConfig | null; onCreate: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const total = config?.stampsPerReward ?? 10;

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      await onCreate();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <section className="glass-panel animate-fade-up rounded-card px-6 pb-7 pt-8 text-center sm:px-8" style={{ animationDelay: '260ms' }} aria-labelledby="onboarding-heading">
      <div className="mx-auto h-28 w-28 animate-float">
        <AcaiBowl className="h-full w-full drop-shadow-[0_16px_20px_rgba(38,18,60,0.25)]" />
      </div>
      <h2 id="onboarding-heading" className="mt-6 font-display text-[25px] font-bold leading-tight text-plum-900">
        Deine digitale Stempelkarte
      </h2>
      <p className="mx-auto mt-2 max-w-[19rem] text-[14.5px] leading-relaxed text-plum-700/75">
        Pro Bowl ein Stempel – bei {total} Stempeln geht deine nächste Bowl auf uns.
        {config?.promotion ? ` Gerade läuft: ${config.promotion.name}.` : ''}
      </p>
      <button
        type="button"
        onClick={create}
        disabled={busy}
        className="mt-6 inline-flex h-[54px] w-full items-center justify-center rounded-control bg-plum-500 text-[16px] font-semibold text-white shadow-[0_14px_28px_-14px_rgba(108,59,155,0.9)] transition active:scale-[0.98] disabled:opacity-60"
      >
        {busy ? 'Karte wird erstellt …' : 'Meine Karte erstellen'}
      </button>
      {error && (
        <p role="alert" className="mt-3 text-[13px] text-red-700">
          {error}
        </p>
      )}
      <p className="mx-auto mt-4 max-w-[20rem] text-[12px] leading-relaxed text-plum-700/60">
        Ohne Namen, ohne E-Mail. Wir speichern nur deine Mitgliedsnummer und deine Stempel. Mit dem Erstellen bestätigst du den Datenschutzhinweis unten auf dieser Seite.
      </p>
    </section>
  );
}
