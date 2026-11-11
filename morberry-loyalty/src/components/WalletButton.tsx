import { Download, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { errorMessage } from '../lib/errors';
import { walletDownloadUrl } from '../services/loyaltyService';
import type { WalletPassInfo } from '../types/loyalty';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

const isApplePlatform = () => /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);

/**
 * Apple devices: "Zu Apple Wallet hinzufügen" — active only when the server issues real signed passes.
 * Other devices (Android, Windows): the web card is the card; Chrome can install it as an app.
 *
 * Note: before launch, replace this button with Apple's official "Add to Apple Wallet" badge artwork
 * (required by Apple's Wallet identity guidelines).
 */
export function WalletButton({ pass, token }: { pass: WalletPassInfo; token: string | null }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const apple = isApplePlatform();

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as InstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  const base = 'inline-flex h-[52px] w-full items-center justify-center gap-2.5 rounded-control text-[15px] font-semibold tracking-[-0.01em] transition-all duration-200 select-none';

  if (!apple) {
    if (!installPrompt) return null;
    return (
      <button type="button" onClick={() => installPrompt.prompt().then(() => setInstallPrompt(null))} className={`${base} bg-plum-800 text-white shadow-lift active:scale-[0.98]`}>
        <Download className="h-[18px] w-[18px]" aria-hidden />
        Karte als App speichern
      </button>
    );
  }

  const enabled = pass.available && !!token;
  const add = async () => {
    if (!token) return;
    setBusy(true);
    setError(null);
    try {
      window.location.href = await walletDownloadUrl(token);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={add}
        disabled={!enabled || busy}
        aria-describedby="wallet-hint"
        className={`${base} ${enabled ? 'bg-black text-white shadow-[0_12px_24px_-12px_rgba(0,0,0,0.7)] hover:bg-neutral-900 active:scale-[0.98]' : 'cursor-not-allowed bg-plum-900/[0.06] text-plum-700/45 ring-1 ring-inset ring-plum-900/10'}`}
      >
        <Wallet className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden />
        {busy ? 'Pass wird erstellt …' : 'Zu Apple Wallet hinzufügen'}
      </button>
      <p id="wallet-hint" className="text-center text-[12.5px] text-plum-700/60" role={error ? 'alert' : undefined}>
        {error ?? (enabled ? 'Mit Benachrichtigung bei jedem neuen Stempel.' : 'Apple Wallet folgt in Kürze.')}
      </p>
    </div>
  );
}
