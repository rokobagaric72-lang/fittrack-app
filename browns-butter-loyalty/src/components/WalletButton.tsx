import { Wallet } from 'lucide-react';
import type { WalletPassInfo } from '../types/loyalty';

/**
 * "Add to Apple Wallet" — only active when the backend reports a real,
 * signed .pkpass is available. No simulated wallet behaviour.
 */
export function WalletButton({ pass }: { pass: WalletPassInfo }) {
  const enabled = pass.available && !!pass.url;

  const content = (
    <>
      <Wallet className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden />
      <span>Zu Apple Wallet hinzufügen</span>
    </>
  );

  const base =
    'inline-flex h-[52px] w-full items-center justify-center gap-2.5 rounded-[16px] text-[15px] font-semibold tracking-[-0.01em] transition-all duration-300 select-none';

  return (
    <div className="flex flex-col items-center gap-2">
      {enabled ? (
        <a
          href={pass.url}
          className={`${base} bg-black text-white shadow-[0_10px_24px_-10px_rgba(0,0,0,0.6)] hover:bg-neutral-900 active:scale-[0.98]`}
        >
          {content}
        </a>
      ) : (
        <button
          type="button"
          disabled
          aria-disabled="true"
          aria-describedby="wallet-hint"
          className={`${base} cursor-not-allowed bg-cocoa-900/[0.07] text-cocoa-700/45 ring-1 ring-inset ring-cocoa-900/10`}
        >
          {content}
        </button>
      )}
      {!enabled && (
        <p id="wallet-hint" className="text-[12px] text-cocoa-600/60">
          Apple Wallet folgt in Kürze.
        </p>
      )}
    </div>
  );
}
