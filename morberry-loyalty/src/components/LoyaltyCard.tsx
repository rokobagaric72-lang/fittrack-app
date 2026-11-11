import { useRef, type PointerEvent } from 'react';
import { BrandLogo } from './BrandLogo';
import { ProgressBar } from './ProgressBar';
import { StampGrid } from './StampGrid';
import type { LoyaltyCard as Card } from '../types/loyalty';

function formatCardNumber(id: string) {
  if (id === 'PREVIEW') return 'Vorschaukarte';
  const digits = id.replace(/\D/g, '').padEnd(8, '0').slice(0, 8);
  return `Nr. ${digits.slice(0, 4)} ${digits.slice(4)}`;
}

export function LoyaltyCard({ card }: { card: Card }) {
  const ref = useRef<HTMLDivElement>(null);
  const { stamps, totalStamps } = card;
  const complete = stamps >= totalStamps;

  // Subtle 3D tilt + moving light reflection, only for fine pointers (desktop).
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    ref.current.style.setProperty('--rx', `${(0.5 - y) * 7}deg`);
    ref.current.style.setProperty('--ry', `${(x - 0.5) * 9}deg`);
    ref.current.style.setProperty('--mx', `${x * 100}%`);
    ref.current.style.setProperty('--my', `${y * 100}%`);
  };
  const onLeave = () => {
    if (!ref.current) return;
    ref.current.style.setProperty('--rx', '0deg');
    ref.current.style.setProperty('--ry', '0deg');
    ref.current.style.setProperty('--mx', '30%');
    ref.current.style.setProperty('--my', '0%');
  };

  return (
    <div className="card-stage animate-fade-up" style={{ animationDelay: '320ms' }}>
      <div
        ref={ref}
        className="wallet-card group relative isolate overflow-hidden rounded-[26px] text-mist-50 shadow-card"
        onPointerMove={onMove}
        onPointerLeave={onLeave}
      >
        {/* Layers: chocolate base → light glows → glass sheen → grain */}
        <div className="card-base absolute inset-0 -z-10" aria-hidden />
        <div className="card-glow absolute inset-0 -z-10" aria-hidden />
        <div className="card-reflection pointer-events-none absolute inset-0" aria-hidden />
        <div className="card-grain pointer-events-none absolute inset-0 -z-10" aria-hidden />
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[26px]" aria-hidden>
          <div className="absolute inset-y-0 -left-1/3 w-1/3 animate-sheen bg-gradient-to-r from-transparent via-white/20 to-transparent" />
        </div>

        <div className="relative flex flex-col px-5 pb-5 pt-5 sm:px-7 sm:pb-7 sm:pt-6">
          {/* Top row */}
          <div className="flex items-start justify-between">
            <div>
              <BrandLogo tone="light" size="sm" />
              <p className="mt-2 text-[10px] font-medium uppercase tracking-[0.24em] text-mist-100/55">
                Açaí and sweet promises
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-mist-100/55">Stempel</p>
              <p className="mt-1.5 text-[25px] font-semibold leading-none tracking-[-0.02em] tabular-nums">
                {stamps}
                <span className="text-[16px] font-medium text-mist-100/50"> / {totalStamps}</span>
              </p>
            </div>
          </div>

          {/* Stamp field */}
          <div className="mt-6 sm:mt-7">
            <StampGrid stamps={stamps} total={totalStamps} />
          </div>

          {/* Progress */}
          <div className="mt-6 sm:mt-7">
            <div className="mb-2.5 flex items-baseline justify-between text-[11px] font-medium tracking-wide text-mist-100/70">
              <span>{complete ? 'Belohnung freigeschaltet' : 'Fortschritt'}</span>
              <span className="tabular-nums text-mist-50/90">
                {Math.round((Math.min(stamps, totalStamps) / totalStamps) * 100)}%
              </span>
            </div>
            <ProgressBar value={stamps} max={totalStamps} />
          </div>

          {/* Footer row */}
          <div className="mt-5 flex items-center justify-between border-t border-mist-50/10 pt-4 text-[10px] font-medium uppercase tracking-[0.2em] text-mist-100/50">
            <span>Mitglied</span>
            <span className="tabular-nums tracking-[0.16em]">{formatCardNumber(card.cardId)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LoyaltyCardSkeleton() {
  return (
    <div className="card-stage" aria-busy="true" aria-label="Deine Karte wird geladen">
      <div className="wallet-card relative overflow-hidden rounded-[26px] shadow-card">
        <div className="card-base absolute inset-0" />
        <div className="relative aspect-[1/0.945] w-full sm:aspect-[1.15/1]">
          <div className="skeleton-shimmer absolute inset-0" />
        </div>
      </div>
    </div>
  );
}
