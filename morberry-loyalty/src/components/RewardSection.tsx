import { Gift, Lock } from 'lucide-react';
import { bowls, progress } from '../../shared/messages.js';
import { AcaiBowl } from './AcaiBowl';
import { Celebration } from './Celebration';
import { ProgressBar } from './ProgressBar';
import type { LoyaltyCard } from '../types/loyalty';

export function RewardSection({ card, celebrateSeed }: { card: LoyaltyCard; celebrateSeed: number | null }) {
  const p = progress(card.stamps, card.totalStamps);
  const { reward } = card;
  const ready = p.complete;

  return (
    <section
      aria-labelledby="reward-heading"
      className={`glass-panel relative animate-fade-up rounded-card px-6 pb-7 pt-8 text-center sm:px-8 ${ready ? 'ring-1 ring-champagne-300/60' : ''}`}
      style={{ animationDelay: '420ms' }}
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-card" aria-hidden>
        <div className={`absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full blur-3xl ${ready ? 'bg-champagne-200/60' : 'bg-lilac/30'}`} />
      </div>
      {celebrateSeed !== null && <Celebration key={celebrateSeed} seed={celebrateSeed} />}

      <p className={`relative text-[12px] font-semibold uppercase tracking-[0.26em] ${ready ? 'text-champagne-500' : 'text-plum-500'}`}>
        {ready ? 'Belohnung freigeschaltet' : 'Deine Belohnung'}
      </p>
      <h2 id="reward-heading" className="relative mt-3 font-display text-[27px] font-bold leading-tight tracking-[-0.01em] text-plum-900">
        {ready ? <span className="gold-text tracking-[0.04em]">YOU DID IT!</span> : 'Etwas Gutes wartet auf dich.'}
      </h2>

      <div className="relative mx-auto mt-6 h-40 w-40 sm:h-44 sm:w-44">
        <div className={`absolute inset-5 rounded-full blur-2xl transition-colors duration-700 ${ready ? 'bg-champagne-300/70' : 'bg-plum-400/20'}`} aria-hidden />
        <div className="relative h-full w-full animate-float">
          {reward.imageUrl ? (
            <img src={reward.imageUrl} alt={reward.description || reward.title} className="h-full w-full rounded-full object-cover shadow-lift" />
          ) : (
            <AcaiBowl title="Açaí-Bowl mit Banane, Erdbeeren, Heidelbeeren und Granola" className="h-full w-full drop-shadow-[0_18px_22px_rgba(38,18,60,0.28)]" />
          )}
        </div>
        <span
          className={`absolute bottom-2 right-1 flex h-11 w-11 items-center justify-center rounded-full shadow-glass ring-1 backdrop-blur-xl transition-all duration-500 ${
            ready ? 'bg-gradient-to-br from-champagne-300 to-champagne-500 text-white ring-white/50' : 'bg-white/75 text-plum-700 ring-white/80'
          }`}
          aria-hidden
        >
          {ready ? <Gift className="h-5 w-5" /> : <Lock className="h-[18px] w-[18px]" />}
        </span>
      </div>

      <p className="relative mt-6 font-display text-[20px] font-bold leading-snug text-plum-800">{ready ? 'Deine nächste Bowl geht auf uns.' : reward.title}</p>
      <p className="relative mx-auto mt-1.5 max-w-[19rem] text-[14px] leading-relaxed text-plum-700/75">
        {ready ? 'Zeig deinen QR-Code an der Kasse – unser Team löst deine Belohnung direkt für dich ein.' : reward.description}
      </p>

      {!ready && (
        <div className="relative mx-auto mt-6 max-w-[17rem]">
          <ProgressBar value={p.stamps} max={p.target} tone="dark" />
        </div>
      )}

      <div
        className={`relative mx-auto mt-5 inline-flex max-w-full items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-medium leading-snug ${
          ready ? 'bg-plum-800 text-champagne-100' : 'bg-white/70 text-plum-700 ring-1 ring-inset ring-white'
        }`}
        role="status"
      >
        {ready ? <Gift className="h-4 w-4 shrink-0 text-champagne-300" aria-hidden /> : <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden />}
        {ready ? 'Bereit zum Einlösen' : `Noch ${bowls(p.remaining)} bis zu deiner Gratis-Bowl`}
      </div>

      {card.rewardsRedeemed > 0 && (
        <p className="relative mt-4 text-[12.5px] text-plum-600/70">
          Schon {card.rewardsRedeemed} {card.rewardsRedeemed === 1 ? 'Gratis-Bowl' : 'Gratis-Bowls'} genossen · Runde {card.round}
        </p>
      )}
    </section>
  );
}
