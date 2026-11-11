import { useRef, useState } from 'react';
import { errorMessage } from '../lib/errors';
import { exportMyData } from '../services/loyaltyService';
import type { CardSource } from '../types/loyalty';
import { BrandLogo } from './BrandLogo';

const STATUS: Partial<Record<CardSource, string>> = {
  preview: 'Vorschau – nicht mit dem Prämien-Server verbunden',
  cached: 'Offline – zuletzt bestätigter Stand',
};

interface FooterProps {
  source: CardSource | null;
  token: string | null;
  onDelete: () => Promise<void>;
}

export function Footer({ source, token, onDelete }: FooterProps) {
  const status = source ? STATUS[source] : undefined;
  const dialog = useRef<HTMLDialogElement>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <footer className="flex flex-col items-center gap-3 pb-2 text-center">
      <BrandLogo size="sm" className="opacity-70" />
      <p className="max-w-[21rem] text-[12.5px] leading-relaxed text-plum-700/65">
        Stempel vergibt das Morberry Team im Store in der Fahrgasse 84. Ein Stempel pro Bowl.
      </p>
      {status && (
        <p role="status" className="rounded-full bg-white/60 px-3 py-1 text-[12px] font-medium text-plum-700/75 ring-1 ring-inset ring-white">
          {status}
        </p>
      )}
      <div className="flex items-center gap-4 text-[12.5px] font-medium text-plum-600">
        <button type="button" className="min-h-[44px] px-1 underline-offset-4 hover:underline" onClick={() => dialog.current?.showModal()}>
          Datenschutz &amp; meine Daten
        </button>
      </div>
      <p className="text-[11.5px] text-plum-700/45">© {new Date().getFullYear()} Morberry · Frankfurt am Main</p>

      <dialog ref={dialog} className="w-[min(92vw,420px)] rounded-panel border-0 bg-ivory p-0 text-left text-plum-900 shadow-lift" onClose={() => setConfirming(false)}>
        <div className="p-6">
          <h2 className="font-display text-[22px] font-bold">Datenschutz</h2>
          <div className="mt-3 space-y-2.5 text-[14px] leading-relaxed text-plum-800/80">
            <p>Deine Stempelkarte funktioniert ohne Namen, E-Mail-Adresse oder Telefonnummer.</p>
            <p>
              Gespeichert werden nur: deine Mitgliedsnummer, deine Stempel und Belohnungen mit Zeitpunkt sowie – falls du Apple Wallet nutzt – eine technische Gerätekennung für Updates. Auf diesem Gerät liegt ein zufälliger
              Schlüssel, mit dem nur du deine Karte öffnen kannst.
            </p>
            <p className="text-[12.5px] text-plum-700/60">Verantwortlich: Morberry, Fahrgasse 84, 60311 Frankfurt am Main · info@morberry.de</p>
          </div>

          {token && (
            <div className="mt-5 space-y-2.5">
              <button type="button" disabled={busy} onClick={() => run(() => exportMyData(token))} className="h-12 w-full rounded-control bg-white text-[14.5px] font-semibold text-plum-800 ring-1 ring-plum-900/10 disabled:opacity-50">
                Meine Daten herunterladen
              </button>
              {!confirming ? (
                <button type="button" disabled={busy} onClick={() => setConfirming(true)} className="h-12 w-full rounded-control text-[14.5px] font-semibold text-red-700 ring-1 ring-red-700/20 disabled:opacity-50">
                  Karte und Daten löschen
                </button>
              ) : (
                <div className="rounded-control bg-red-50 p-3.5 ring-1 ring-red-700/15">
                  <p className="text-[13.5px] leading-snug text-red-900">Alle Stempel und Belohnungen gehen unwiderruflich verloren. Wirklich löschen?</p>
                  <div className="mt-3 flex gap-2">
                    <button type="button" className="h-11 flex-1 rounded-control bg-white text-[14px] font-semibold text-plum-800 ring-1 ring-plum-900/10" onClick={() => setConfirming(false)}>
                      Abbrechen
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      className="h-11 flex-1 rounded-control bg-red-700 text-[14px] font-semibold text-white disabled:opacity-50"
                      onClick={() =>
                        run(async () => {
                          await onDelete();
                          dialog.current?.close();
                        })
                      }
                    >
                      Endgültig löschen
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
          {error && (
            <p role="alert" className="mt-3 text-[13px] text-red-700">
              {error}
            </p>
          )}
          <button type="button" onClick={() => dialog.current?.close()} className="mt-5 h-12 w-full rounded-control bg-plum-800 text-[14.5px] font-semibold text-white">
            Schließen
          </button>
        </div>
      </dialog>
    </footer>
  );
}
