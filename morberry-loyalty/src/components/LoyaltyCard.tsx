import { useEffect, useRef, type PointerEvent } from 'react';
import { progress } from '../../shared/messages.js';
import { BrandLogo } from './BrandLogo';
import { ProgressBar } from './ProgressBar';
import { QrCode } from './QrCode';
import { StampGrid } from './StampGrid';
import type { CardSource, LoyaltyCard as Card } from '../types/loyalty';

interface LoyaltyCardProps {
  card: Card;
  source: CardSource;
  qrCode: string | null;
  /** Changes on every confirmed new stamp → replays the card reaction. */
  pulseKey: number;
}

export function LoyaltyCard({ card, source, qrCode, pulseKey }: LoyaltyCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const pulseRef = useRef<HTMLDivElement>(null);
  const p = progress(card.stamps, card.totalStamps);

  // Subtle confirmation: the card breathes once. The stamps themselves animate in StampGrid.
  useEffect(() => {
    if (!pulseKey || !pulseRef.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    pulseRef.current.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.014)' }, { transform: 'scale(1)' }], { duration: 620, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  }, [pulseKey]);

  // Subtle 3D tilt + moving reflection, fine pointers only.
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    ref.current.style.setProperty('--rx', `${(0.5 - y) * 5}deg`);
    ref.current.style.setProperty('--ry', `${(x - 0.5) * 7}deg`);
    ref.current.style.setProperty('--mx', `${x * 100}%`);
    ref.current.style.setProperty('--my', `${y * 100}%`);
  };
  const onLeave = () => {
    if (!ref.current) return;
    for (const [k, v] of [['--rx', '0deg'], ['--ry', '0deg'], ['--mx', '30%'], ['--my', '0%']]) ref.current.style.setProperty(k, v);
  };

  return (
    <div className="card-stage animate-fade-up" style={{ animationDelay: '240ms' }}>
      <div ref={pulseRef}>
      <div
        ref={ref}
        className={`wallet-card relative isolate overflow-hidden rounded-card text-mist-50 shadow-card ${p.complete ? 'is-complete' : ''}`}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
      >
        <div className="card-base absolute inset-0 -z-10" aria-hidden />
        <div className="card-glow absolute inset-0 -z-10" aria-hidden />
        <div className="card-grain pointer-events-none absolute inset-0 -z-10" aria-hidden />
        <div className="card-reflection pointer-events-none absolute inset-0" aria-hidden />
        {pulseKey > 0 && <div key={`flash-${pulseKey}`} className="card-flash pointer-events-none absolute inset-0 animate-flash" aria-hidden />}
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-card" aria-hidden>
          <div key={`sheen-${pulseKey}`} className="absolute inset-y-0 -left-1/3 w-1/3 animate-sheen bg-gradient-to-r from-transparent via-white/[0.14] to-transparent" style={{ animationDelay: pulseKey ? '150ms' : '900ms' }} />
        </div>

        <div className="relative flex flex-col px-5 pb-6 pt-5 sm:px-7 sm:pt-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <BrandLogo tone="light" size="sm" />
              <p className="mt-2 truncate text-[11px] font-medium uppercase tracking-[0.2em] text-mist-100/60">Açaí and sweet promises</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-mist-100/60">Stempel</p>
              <p className="mt-1.5 text-[26px] font-semibold leading-none tracking-[-0.02em] tabular-nums" aria-live="polite">
                {p.stamps}
                <span className="text-[16px] font-medium text-mist-100/50"> / {p.target}</span>
              </p>
            </div>
          </div>

          {/* Stamps */}
          <div className="mt-6">
            <StampGrid stamps={p.stamps} total={p.target} round={card.round} />
          </div>

          {/* Progress */}
          <div className="mt-6">
            <div className="mb-2.5 flex items-baseline justify-between text-[12px] font-medium text-mist-100/75">
              <span className={p.complete ? 'text-champagne-200' : ''}>{p.complete ? 'Bereit zum Einlösen' : card.round > 1 ? `Runde ${card.round}` : 'Fortschritt'}</span>
              <span className="tabular-nums text-mist-50/90">{p.percent}%</span>
            </div>
            <ProgressBar value={p.stamps} max={p.target} />
          </div>

          {/* QR */}
          <div className="mt-6 flex items-center gap-4 rounded-[20px] border border-mist-50/10 bg-white/[0.06] p-3.5">
            <div className="relative h-[104px] w-[104px] shrink-0 overflow-hidden rounded-[14px] bg-white p-1.5 shadow-[0_8px_18px_-10px_rgba(0,0,0,0.6)]">
              {qrCode ? (
                <QrCode value={qrCode} className="h-full w-full" label={`QR-Code der Mitgliedskarte ${card.memberNumber}`} />
              ) : (
                <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-mist-100 text-center text-[11px] leading-tight text-plum-600/70">
                  {source === 'server' ? 'Lädt …' : 'Offline'}
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[15px] font-semibold leading-snug">An der Kasse vorzeigen</p>
              <p className="mt-1 text-[12.5px] leading-snug text-mist-100/65">
                {qrCode ? 'Der Code erneuert sich automatisch und funktioniert nur einmal.' : source === 'server' ? 'Dein Code wird geladen.' : 'Der Code erscheint, sobald du wieder online bist. Dein Team kann auch die Nummer eingeben.'}
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-5 flex items-center justify-between text-[11px] font-medium uppercase tracking-[0.18em] text-mist-100/55">
            <span>Mitglied</span>
            <span className="tabular-nums tracking-[0.14em] text-mist-100/80">Nr. {card.memberNumber}</span>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}

export function LoyaltyCardSkeleton() {
  return (
    <div className="card-stage" aria-busy="true" aria-label="Deine Karte wird geladen">
      <div className="wallet-card relative overflow-hidden rounded-card shadow-card">
        <div className="card-base absolute inset-0" />
        <div className="relative aspect-[1/1.28] w-full">
          <div className="skeleton-shimmer absolute inset-0" />
        </div>
      </div>
    </div>
  );
}
