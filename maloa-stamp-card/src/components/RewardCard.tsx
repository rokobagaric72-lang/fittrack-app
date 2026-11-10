import { Lock } from 'lucide-react';
import type { Reward, StampProgress } from '../types/loyalty';
import { PokeBowlArt } from './PokeBowlArt';

interface RewardCardProps {
  reward: Reward;
  progress: StampProgress;
}

export function RewardCard({ reward, progress }: RewardCardProps) {
  return (
    <section
      aria-labelledby="reward-title"
      className="glass animate-rise overflow-hidden rounded-[1.75rem] p-5 sm:p-6"
      style={{ ['--delay' as string]: '420ms' }}
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[1.75rem]" aria-hidden="true">
        <div className="float-glow absolute -right-10 -top-16 h-52 w-52 rounded-full bg-coral/25 blur-3xl" />
        <div className="absolute -bottom-24 left-6 h-44 w-44 rounded-full bg-sand/10 blur-3xl" />
        <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />
      </div>

      <div className="relative flex items-center gap-5">
        <div className="relative shrink-0">
          <div className="absolute inset-2 rounded-full bg-coral/30 blur-xl" aria-hidden="true" />
          <div className="relative grid h-[5.5rem] w-[5.5rem] place-items-center rounded-full bg-white/10 ring-1 ring-inset ring-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_14px_28px_-10px_rgba(0,0,0,0.6)] sm:h-24 sm:w-24">
            <PokeBowlArt className="h-[86%] w-[86%] drop-shadow-[0_6px_10px_rgba(0,0,0,0.35)]" />
          </div>
        </div>

        <div className="min-w-0">
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.22em] text-coral">Dein Reward</p>
          <h2 id="reward-title" className="text-balance mt-1.5 text-[1.2rem] font-semibold leading-snug tracking-tight text-sand sm:text-[1.35rem]">
            {reward.title}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-sand/65">{reward.description}</p>
        </div>
      </div>

      <div className="relative mt-5 flex items-center justify-between rounded-2xl bg-black/15 px-4 py-3 ring-1 ring-inset ring-white/10">
        <span className="flex items-center gap-2 text-[0.8rem] font-medium text-sand/75">
          <Lock className="h-3.5 w-3.5 text-sand/50" strokeWidth={2.2} aria-hidden="true" />
          {progress.isComplete ? 'Bereit zum Einlösen' : `Freigeschaltet mit Stempel ${progress.required}`}
        </span>
        <span className="tabular text-[0.8rem] font-semibold text-sand">
          {progress.collected}/{progress.required}
        </span>
      </div>
    </section>
  );
}
