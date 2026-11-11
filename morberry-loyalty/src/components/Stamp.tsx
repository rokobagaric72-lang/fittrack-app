import { Gift } from 'lucide-react';
import { useRef } from 'react';
import { AcaiBowl } from './AcaiBowl';

interface StampProps {
  index: number;
  filled: boolean;
  /** Pop-in on mount (first paint or a newly confirmed stamp). */
  animate: boolean;
  /** Extra light flash: a live, newly confirmed stamp. */
  flash: boolean;
  delayMs: number;
  isReward: boolean;
}

/** Animation settings are captured on mount, so background refreshes never cut an animation short. */
function CollectedBowl({ index, animate, flash, delayMs, isReward }: Omit<StampProps, 'filled'>) {
  const initial = useRef({ animate, flash, delayMs }).current;
  return (
    <div className="absolute inset-0">
      {initial.flash && (
        <>
          <span className="stamp-glow absolute -inset-[35%] animate-flash rounded-full" style={{ animationDelay: `${initial.delayMs + 120}ms` }} aria-hidden />
          <span className="absolute inset-0 animate-ripple rounded-full border border-mist-50/80" style={{ animationDelay: `${initial.delayMs + 200}ms` }} aria-hidden />
        </>
      )}
      {isReward && <span className="absolute -inset-[6%] rounded-full border border-champagne-300/70" aria-hidden />}
      <div className={`stamp-bowl absolute inset-[3%] ${initial.animate ? 'animate-stamp-pop' : ''}`} style={initial.animate ? { animationDelay: `${initial.delayMs}ms` } : undefined}>
        <AcaiBowl className="h-full w-full" rotate={index * 47} />
      </div>
    </div>
  );
}

export function Stamp({ index, filled, animate, flash, delayMs, isReward }: StampProps) {
  const label = isReward
    ? filled
      ? `Belohnungsfeld ${index + 1}: gesammelt`
      : `Belohnungsfeld ${index + 1}: hier wartet deine Gratis-Bowl`
    : filled
      ? `Stempel ${index + 1}: gesammelt`
      : `Stempel ${index + 1}: offen`;

  return (
    <li className="relative aspect-square" aria-label={label}>
      <div className={`stamp-slot absolute inset-0 flex items-center justify-center rounded-full ${isReward ? 'is-reward' : ''}`} aria-hidden>
        {!filled &&
          (isReward ? (
            <Gift className="h-[40%] w-[40%] text-champagne-200/85" strokeWidth={1.6} />
          ) : (
            <span className="text-[13px] font-medium tabular-nums text-mist-100/40 sm:text-[14px]">{index + 1}</span>
          ))}
      </div>
      {filled && <CollectedBowl index={index} animate={animate} flash={flash} delayMs={delayMs} isReward={isReward} />}
    </li>
  );
}
