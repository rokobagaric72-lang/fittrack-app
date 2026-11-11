import { useRef } from 'react';
import { Gift } from 'lucide-react';
import { AcaiBowl } from './AcaiBowl';

interface StampProps {
  index: number;
  filled: boolean;
  /** Animate the stamp landing (first load or newly received stamp). */
  animate: boolean;
  delayMs: number;
  isReward: boolean;
}

/**
 * The collected bowl. Animation settings are captured on mount, so later
 * re-renders (e.g. background refreshes) can never cut a running animation short.
 */
function CollectedBowl({ index, animate, delayMs }: Pick<StampProps, 'index' | 'animate' | 'delayMs'>) {
  const initial = useRef({ animate, delayMs }).current;
  return (
    <div className="absolute inset-0">
      {initial.animate && (
        <span
          className="absolute inset-0 animate-ripple rounded-full border border-lilac/70"
          style={{ animationDelay: `${initial.delayMs + 260}ms` }}
          aria-hidden
        />
      )}
      <div
        className={`stamp-bowl absolute inset-[2%] ${initial.animate ? 'animate-stamp-pop' : ''}`}
        style={initial.animate ? { animationDelay: `${initial.delayMs}ms` } : undefined}
      >
        <AcaiBowl className="h-full w-full" rotate={index * 47} />
      </div>
    </div>
  );
}

export function Stamp({ index, filled, animate, delayMs, isReward }: StampProps) {
  const label = filled ? `Stempel ${index + 1}: gesammelt` : `Stempel ${index + 1}: offen`;

  return (
    <li className="relative aspect-square" aria-label={label}>
      {/* Empty frosted slot (always rendered underneath) */}
      <div className="stamp-slot absolute inset-0 flex items-center justify-center rounded-full" aria-hidden>
        {!filled &&
          (isReward ? (
<Gift className="h-[40%] w-[40%] text-mist-100/45" strokeWidth={1.8} />
          ) : (
            <span className="text-[12px] font-medium tabular-nums text-mist-100/35 sm:text-[13px]">{index + 1}</span>
          ))}
      </div>

      {filled && <CollectedBowl index={index} animate={animate} delayMs={delayMs} />}
    </li>
  );
}
