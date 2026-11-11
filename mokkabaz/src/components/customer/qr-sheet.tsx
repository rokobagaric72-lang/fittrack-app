"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { CoffeeCup } from "@/components/card/coffee-cup";
import { Spinner } from "@/components/ui/button";
import { cn } from "@/lib/cn";

interface TokenState {
  svg: string;
  expiresAt: number; // Server-Zeit in Sekunden
  offset: number; // Server-Zeit minus lokale Zeit
  shortCode: string;
}

/**
 * Vollbild-QR-Code. Der Token wird automatisch erneuert, bevor er abläuft
 * (Standard: 90 s Gültigkeit, Erneuerung nach ~60 s). Nach einem
 * erfolgreichen Stempel zeigt das Sheet eine Bestätigung.
 */
export function QrSheet({
  open,
  onClose,
  stampEvent,
  stamps,
  required,
  rewardsAvailable,
}: {
  open: boolean;
  onClose: () => void;
  stampEvent: { added: number; key: number } | null;
  stamps: number;
  required: number;
  rewardsAvailable: number;
}) {
  const [token, setToken] = useState<TokenState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [success, setSuccess] = useState<number | null>(null);
  const openedAt = useRef<number>(0);

  // Token laden & rotieren
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    openedAt.current = Date.now();

    async function load() {
      try {
        const res = await fetch("/api/card/qr", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.message ?? "Fehler");
        const svg = await QRCode.toString(data.token, {
          type: "svg",
          errorCorrectionLevel: "M",
          margin: 0,
          color: { dark: "#16100c", light: "#00000000" },
        });
        if (cancelled) return;
        const offset = data.serverTime * 1000 - Date.now();
        setToken({ svg, expiresAt: data.expiresAt, offset, shortCode: data.shortCode });
        setError(null);
        const ttl = data.expiresAt * 1000 - (Date.now() + offset);
        timer = setTimeout(load, Math.max(5000, ttl - 30_000));
      } catch {
        if (cancelled) return;
        setError("QR-Code konnte nicht geladen werden. Bitte Internetverbindung prüfen.");
        timer = setTimeout(load, 4000);
      }
    }
    load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open]);

  // Countdown
  useEffect(() => {
    if (!open) return;
    const i = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(i);
  }, [open]);

  // Erfolg anzeigen, wenn während des geöffneten Sheets gestempelt wurde
  // (onClose über Ref, damit das regelmäßige Neuladen den Timer nicht neu startet)
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    if (!open || !stampEvent || stampEvent.key < openedAt.current) return;
    setSuccess(stampEvent.added);
    const t = setTimeout(() => onCloseRef.current(), 3200);
    return () => clearTimeout(t);
  }, [stampEvent, open]);

  // ESC schließt
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const remaining = token ? Math.max(0, Math.round((token.expiresAt * 1000 - (now + token.offset)) / 1000)) : 0;
  const total = 90;
  const progress = Math.min(1, remaining / total);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-espresso-900/95 backdrop-blur-md" role="dialog" aria-modal="true" aria-label="Ihr QR-Code">
      <div className="flex items-center justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="brand-wordmark text-cream-100">MOKKABAZ</div>
        <button onClick={onClose} className="rounded-full bg-cream-100/10 p-2.5 text-cream-100" aria-label="Schließen">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-6 pb-10">
        {success ? (
          <div className="flex animate-pop flex-col items-center text-center text-cream-100">
            <div className="relative flex h-36 w-36 items-center justify-center rounded-full bg-gradient-to-br from-gold-400 to-latte-500 text-espresso-900 shadow-lift">
              <CoffeeCup className="h-20 w-20" steam />
              <span className="absolute -top-1 -right-1 flex h-12 w-12 items-center justify-center rounded-full bg-cream-100 font-display text-2xl font-bold text-espresso-900 shadow-soft">
                +{success}
              </span>
            </div>
            <h2 className="mt-8 font-display text-4xl font-semibold">Gestempelt!</h2>
            <p className="mt-2 text-cream-100/75">
              {rewardsAvailable > 0
                ? "Ihre Prämie ist bereit – genießen Sie sie!"
                : `${stamps} von ${required} Stempeln gesammelt. Vielen Dank für Ihren Besuch!`}
            </p>
          </div>
        ) : (
          <>
            <p className="mb-6 text-center text-sm text-cream-100/70">Bitte an der Kasse vorzeigen</p>
            <div className="relative w-full max-w-[20rem] rounded-[2rem] bg-cream-50 p-6 shadow-lift">
              <div className="aspect-square w-full">
                {token ? (
                  <div
                    className={cn("h-full w-full transition-opacity [&>svg]:h-full [&>svg]:w-full", remaining === 0 && "opacity-20")}
                    dangerouslySetInnerHTML={{ __html: token.svg }}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-coffee-800">
                    {error ? <p className="text-center text-sm">{error}</p> : <Spinner className="h-8 w-8" />}
                  </div>
                )}
              </div>
              <div className="mt-5 flex items-center justify-between">
                <div>
                  <div className="text-[0.6rem] font-semibold tracking-[0.2em] text-coffee-800/50 uppercase">Kartencode</div>
                  <div className="font-mono text-lg font-semibold tracking-[0.2em] text-espresso-900">{token?.shortCode ?? "····-····"}</div>
                </div>
                <svg viewBox="0 0 36 36" className="h-10 w-10 -rotate-90" aria-label={`Erneuert sich in ${remaining} Sekunden`}>
                  <circle cx="18" cy="18" r="15" fill="none" stroke="var(--color-sand-300)" strokeWidth="3" />
                  <circle
                    cx="18"
                    cy="18"
                    r="15"
                    fill="none"
                    stroke="var(--color-caramel-600)"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray={`${progress * 94.2} 94.2`}
                    className="transition-[stroke-dasharray] duration-500"
                  />
                </svg>
              </div>
            </div>
            <p className="mt-6 max-w-xs text-center text-xs leading-relaxed text-cream-100/55">
              Der QR-Code erneuert sich automatisch und ist jeweils nur kurz gültig. Tipp: Bildschirmhelligkeit erhöhen.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
