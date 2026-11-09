"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { BeanMark } from "@/components/ui/logo";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const KEY = "mkb-install-dismissed";

/** Hinweis "Zum Home-Bildschirm hinzufügen" (Android: echter Prompt, iOS: Anleitung) */
export function InstallHint() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = localStorage.getItem(KEY) === "1";
    } catch {}
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (dismissed || standalone) return;
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- einmalige Erkennung der Plattform nach Mount
    setIos(isIos);
    if (isIos) setHidden(false);
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setHidden(false);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  function dismiss() {
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
    setHidden(true);
  }

  if (hidden) return null;
  return (
    <div className="flex items-start gap-4 rounded-3xl bg-white/70 p-5 ring-1 ring-sand-300/60">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-espresso-900">
        <BeanMark className="h-6 w-6 text-gold-400" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-semibold">Karte auf den Home-Bildschirm</div>
        {ios ? (
          <p className="mt-1 text-sm text-coffee-800/75">
            Tippen Sie unten auf <strong>Teilen</strong> und dann auf <strong>„Zum Home-Bildschirm“</strong> – so ist Ihre
            Karte immer griffbereit.
          </p>
        ) : (
          <p className="mt-1 text-sm text-coffee-800/75">Mit einem Tipp installiert – ganz ohne App Store.</p>
        )}
        <div className="mt-3 flex gap-2">
          {deferred && (
            <Button
              size="sm"
              onClick={async () => {
                await deferred.prompt();
                await deferred.userChoice;
                setDeferred(null);
                dismiss();
              }}
            >
              Installieren
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={dismiss}>
            Später
          </Button>
        </div>
      </div>
    </div>
  );
}
