import { useState } from 'react';
import { Check, Circle, Gift } from 'lucide-react';
import type { StampCard as StampCardData, StampProgress } from '../types/loyalty';
import { BrandLogo, BrandMonogram } from './BrandLogo';
import { ProgressBar } from './ProgressBar';
import { StampSlot } from './StampSlot';

interface StampCardProps {
  card: StampCardData;
  progress: StampProgress;
}

const dateFormat = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: 'long', year: 'numeric' });

function SlotDetail({ card, position }: { card: StampCardData; position: number }) {
  const stamp = card.stamps.find((s) => s.position === position);
  if (!stamp) return null;
  const isReward = position === card.requiredStamps;

  let icon = <Circle className="h-3.5 w-3.5 text-sand/50" strokeWidth={2} aria-hidden="true" />;
  let text = `Feld ${position} – wird bei deinem nächsten Besuch gestempelt.`;

  if (stamp.status === 'stamped') {
    icon = <Check className="h-3.5 w-3.5 text-foam" strokeWidth={2.6} aria-hidden="true" />;
    text = `Stempel ${position} gesammelt${stamp.stampedAt ? ` · ${dateFormat.format(new Date(stamp.stampedAt))}` : ''}`;
  } else if (isReward) {
    icon = <Gift className="h-3.5 w-3.5 text-gold" strokeWidth={2} aria-hidden="true" />;
    text = 'Feld 10 – hier wartet deine Gratis-Bowl.';
  }

  return (
    <p key={position} className="fade-swap flex items-center justify-center gap-2 text-[0.8rem] text-sand/70">
      {icon}
      <span>{text}</span>
    </p>
  );
}

export function StampCard({ card, progress }: StampCardProps) {
  const [selected, setSelected] = useState<number>(1);

  return (
    <section
      aria-labelledby="stampcard-title"
      className="glass animate-rise overflow-hidden rounded-[2rem] p-5 sm:p-7"
      style={{ ['--delay' as string]: '180ms' }}
    >
      {/* dezente, schwebende Lichtreflexe */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2rem]" aria-hidden="true">
        <div className="float-glow absolute -left-16 -top-24 h-56 w-56 rounded-full bg-foam/20 blur-3xl" />
        <div className="absolute -bottom-20 -right-10 h-48 w-48 rounded-full bg-lagoon-500/25 blur-3xl" />
        <div className="card-sheen" />
        <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />
      </div>

      <div className="relative">
        <header className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <BrandMonogram className="h-9 w-9 drop-shadow-[0_4px_10px_rgba(0,0,0,0.35)]" />
            <BrandLogo width={4.6} showSubline={false} />
          </div>
          <div className="text-right">
            <p id="stampcard-title" className="text-[0.62rem] font-semibold uppercase tracking-[0.22em] text-sand/60">
              Stempelkarte
            </p>
            <p className="tabular mt-1 text-[0.7rem] font-medium tracking-wider text-sand/40">
              Nr. {card.cardId.replace(/\D/g, '').padStart(4, '0')}
            </p>
          </div>
        </header>

        <ol className="mt-7 grid grid-cols-5 gap-x-[clamp(0.55rem,3vw,1rem)] gap-y-[clamp(0.7rem,3.5vw,1.15rem)] p-0">
          {card.stamps.map((stamp) => (
            <StampSlot
              key={stamp.position}
              stamp={stamp}
              total={card.requiredStamps}
              selected={selected === stamp.position}
              onSelect={setSelected}
            />
          ))}
        </ol>

        <div className="mt-5 min-h-[1.25rem]" aria-live="polite">
          <SlotDetail card={card} position={selected} />
        </div>

        <div className="mt-6 h-px w-full bg-gradient-to-r from-transparent via-white/15 to-transparent" />

        <div className="mt-5">
          <div className="mb-3 flex items-end justify-between">
            <div>
              <p className="text-[0.62rem] font-semibold uppercase tracking-[0.22em] text-sand/55">Fortschritt</p>
              <p className="tabular mt-1 text-2xl font-semibold tracking-tight text-sand">
                {progress.collected}
                <span className="text-sand/40"> / {progress.required}</span>
                <span className="ml-2 text-sm font-medium text-sand/50">Stempel</span>
              </p>
            </div>
            <p className="tabular rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-foam ring-1 ring-inset ring-white/10">
              {progress.percent} %
            </p>
          </div>
          <ProgressBar value={progress.percent} label="Fortschritt deiner Stempelkarte" />
        </div>
      </div>
    </section>
  );
}
