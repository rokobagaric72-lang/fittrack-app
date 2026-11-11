"use client";

import { useSyncExternalStore } from "react";

const isAppleDevice = () =>
  /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent);

/**
 * "Zu Apple Wallet hinzufügen" – nur auf Apple-Geräten sichtbar.
 * Lädt /api/wallet/apple (.pkpass); Safari öffnet daraufhin den Wallet-Dialog.
 * Hinweis: Für den Livegang die offizielle Apple-Badge-Grafik verwenden
 * (developer.apple.com/wallet/add-to-apple-wallet-guidelines).
 */
export function AppleWalletButton() {
  const show = useSyncExternalStore(
    () => () => undefined,
    isAppleDevice,
    () => false,
  );
  if (!show) return null;
  return (
    <a
      href="/api/wallet/apple"
      className="mx-auto mt-4 flex h-12 w-fit items-center gap-2.5 rounded-xl bg-black px-5 text-white shadow-soft transition active:scale-[0.97]"
      aria-label="Zu Apple Wallet hinzufügen"
    >
      <svg viewBox="0 0 32 24" className="h-6 w-8" aria-hidden="true">
        <rect x="1" y="1" width="30" height="22" rx="4" fill="#fff" />
        <rect x="1" y="5" width="30" height="5" fill="#3a9ff5" />
        <rect x="1" y="9" width="30" height="5" fill="#f5b72a" />
        <rect x="1" y="13" width="30" height="5" fill="#45c26b" />
        <path d="M1 16h9c2 0 3 3 6 3s4-3 6-3h9v3a4 4 0 0 1-4 4H5a4 4 0 0 1-4-4z" fill="#1c1c1e" />
      </svg>
      <span className="text-left leading-tight">
        <span className="block text-[0.62rem] opacity-80">Hinzufügen zu</span>
        <span className="block text-[0.95rem] font-semibold">Apple Wallet</span>
      </span>
    </a>
  );
}
