"use client";
import { cn } from "@/lib/cn";
import { BeanMark } from "@/components/ui/logo";
import { StampGrid } from "./stamp-grid";

export function LoyaltyCard({
  name,
  stamps,
  required,
  rewardTitle,
  shortCode,
  animateFrom,
  blocked,
  className,
}: {
  name: string;
  stamps: number;
  required: number;
  rewardTitle: string;
  shortCode: string;
  animateFrom?: number | null;
  blocked?: boolean;
  className?: string;
}) {
  const remaining = Math.max(0, required - stamps);
  return (
    <div
      className={cn(
        "grain relative overflow-hidden rounded-[2rem] bg-[radial-gradient(120%_90%_at_10%_0%,#4a3226_0%,#2b1d16_45%,#16100c_100%)] p-6 text-cream-100 shadow-lift sm:p-7",
        className,
      )}
    >
      {/* Glanzeffekt */}
      <div className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 animate-shine bg-gradient-to-r from-transparent via-white/[0.07] to-transparent" />
      <div className="pointer-events-none absolute -top-24 -right-20 h-64 w-64 rounded-full bg-gold-400/10 blur-3xl" />

      <div className="relative flex items-start justify-between">
        <div>
          <div className="brand-wordmark text-xl text-cream-100">MOKKABAZ</div>
          <div className="mt-1 text-[0.62rem] font-semibold tracking-[0.3em] text-gold-400/80 uppercase">
            Stempelkarte
          </div>
        </div>
        <BeanMark className="h-8 w-8 text-gold-400/90" />
      </div>

      <div className="relative mt-7">
        <StampGrid stamps={stamps} required={required} animateFrom={animateFrom} />
      </div>

      <div className="relative mt-7 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="text-[0.65rem] tracking-[0.2em] text-cream-100/50 uppercase">Karteninhaber</div>
          <div className="truncate font-display text-xl font-semibold">{name}</div>
        </div>
        <div className="text-right">
          <div className="font-display text-4xl leading-none font-semibold tabular-nums">
            {stamps}
            <span className="text-xl text-cream-100/50">/{required}</span>
          </div>
        </div>
      </div>

      <div className="relative mt-4 border-t border-cream-100/10 pt-4 text-sm text-cream-100/80">
        {blocked ? (
          <span className="text-[#f0a493]">Diese Karte ist derzeit gesperrt. Bitte sprechen Sie uns an.</span>
        ) : remaining === 0 ? (
          <span>Karte voll – Ihre Prämie wird freigeschaltet!</span>
        ) : (
          <>
            Noch <strong className="text-gold-400">{remaining}</strong> {remaining === 1 ? "Stempel" : "Stempel"} bis:{" "}
            <span className="text-cream-100">{rewardTitle}</span>
          </>
        )}
        <div className="mt-1 font-mono text-[0.7rem] tracking-widest text-cream-100/35">{shortCode}</div>
      </div>
    </div>
  );
}
