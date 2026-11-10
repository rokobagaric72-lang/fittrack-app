import { Gift, Lock, Sparkles } from 'lucide-react';
import { CookieArt } from './CookieArt';
import { ProgressBar } from './ProgressBar';
import type { LoyaltyCard } from '../types/loyalty';

export function RewardSection({ card }: { card: LoyaltyCard }) {
  const { stamps, totalStamps, reward } = card;
  const remaining = Math.max(0, totalStamps - stamps);
  const unlocked = remaining === 0;

  return (
    <section
      aria-labelledby="reward-heading"
      className="glass-panel relative animate-fade-up overflow-hidden rounded-[28px] px-6 pb-7 pt-8 text-center sm:px-8"
      style={{ animationDelay: '520ms' }}
    >
      <div className="pointer-events-none absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-butter/40 blur-3xl" aria-hidden />

      <p className="relative text-[11px] font-semibold uppercase tracking-[0.3em] text-cocoa-500">Your Reward</p>
      <h2
        id="reward-heading"
        className="relative mt-3 font-display text-[28px] font-semibold leading-tight tracking-[-0.015em] text-cocoa-900"
      >
        Something sweet is waiting.
      </h2>

      <div className="relative mx-auto mt-6 h-44 w-44 sm:h-52 sm:w-52">
        <div
          className={`absolute inset-6 rounded-full blur-2xl transition-colors duration-700 ${
            unlocked ? 'animate-glow bg-butter/80' : 'bg-cocoa-400/25'
          }`}
          aria-hidden
        />
        <div className="relative h-full w-full animate-float">
          {reward.imageUrl ? (
            <img
              src={reward.imageUrl}
              alt={reward.description}
              className={`h-full w-full rounded-full object-cover drop-shadow-2xl transition duration-700 ${
                unlocked ? '' : 'saturate-[0.85]'
              }`}
            />
          ) : (
            <CookieArt className="h-full w-full drop-shadow-[0_18px_22px_rgba(43,26,16,0.28)]" />
          )}
        </div>
        <span
          className={`absolute bottom-3 right-2 flex h-11 w-11 items-center justify-center rounded-full shadow-glass ring-1 backdrop-blur-xl transition-all duration-500 ${
            unlocked
              ? 'bg-cocoa-800 text-butter ring-white/20'
              : 'bg-white/60 text-cocoa-700 ring-white/70'
          }`}
          aria-hidden
        >
          {unlocked ? <Gift className="h-5 w-5" /> : <Lock className="h-[18px] w-[18px]" />}
        </span>
      </div>

      <p className="relative mt-6 font-display text-[21px] font-semibold text-cocoa-800">{reward.title}</p>
      <p className="relative mx-auto mt-1.5 max-w-[18rem] text-[14px] leading-relaxed text-cocoa-600/75">
        {reward.description}
      </p>

      <div className="relative mx-auto mt-6 max-w-[17rem]">
        <ProgressBar value={stamps} max={totalStamps} tone="dark" />
      </div>

      <div
        className={`relative mx-auto mt-5 inline-flex max-w-[19rem] items-center gap-2.5 rounded-[18px] px-4 py-2.5 text-left text-[12.5px] leading-snug [text-wrap:balance] font-medium ring-1 ring-inset ${
          unlocked
            ? 'bg-cocoa-800 text-cream-50 ring-cocoa-900/20'
            : 'bg-white/45 text-cocoa-700 ring-white/70'
        }`}
        role="status"
      >
        {unlocked ? <Sparkles className="h-4 w-4 text-butter" aria-hidden /> : <Lock className="h-3.5 w-3.5" aria-hidden />}
        {unlocked
          ? 'Congratulations! Your reward is unlocked.'
          : `Collect ${remaining} more ${remaining === 1 ? 'stamp' : 'stamps'} to unlock your reward.`}
      </div>
    </section>
  );
}
