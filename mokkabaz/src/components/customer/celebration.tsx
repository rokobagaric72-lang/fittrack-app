"use client";

import { GiftIcon } from "@/components/card/coffee-cup";
import { Button } from "@/components/ui/button";
import type { CustomerReward } from "@/lib/types";

const CONFETTI = Array.from({ length: 28 }, (_, i) => i);

/** Feier-Overlay, wenn eine Prämie freigeschaltet wurde */
export function Celebration({ reward, onClose }: { reward: CustomerReward; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/60 p-4 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {CONFETTI.map((i) => (
          <span
            key={i}
            className="absolute top-[-5%] h-3 w-1.5 rounded-sm"
            style={{
              left: `${(i * 37) % 100}%`,
              background: ["#d9b57a", "#f7f1e8", "#b8936a", "#5d6b4f"][i % 4],
              animation: `confetti ${2.2 + (i % 5) * 0.35}s ${(i % 7) * 0.12}s ease-in forwards`,
            }}
          />
        ))}
      </div>
      <style>{`@keyframes confetti{to{transform:translateY(110vh) rotate(${720}deg);opacity:.2}}`}</style>
      <div className="relative w-full max-w-sm animate-pop rounded-[2rem] bg-cream-50 p-7 text-center shadow-lift">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-gold-400 to-latte-500 text-espresso-900">
          <GiftIcon className="h-10 w-10" />
        </div>
        <div className="mt-5 text-[0.7rem] font-semibold tracking-[0.22em] text-caramel-600 uppercase">Prämie freigeschaltet</div>
        <h2 className="mt-1 font-display text-3xl leading-tight font-semibold">{reward.title}</h2>
        <p className="mt-3 text-sm text-coffee-800/75">
          Zeigen Sie beim nächsten Besuch einfach Ihren QR-Code – unser Team löst die Prämie für Sie ein.
        </p>
        <Button size="lg" className="mt-6 w-full" onClick={onClose}>
          Wunderbar!
        </Button>
      </div>
    </div>
  );
}
