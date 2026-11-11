import { useRef } from 'react';
import { CookieStamp } from './CookieStamp';

interface StampProps {
  index: number;
  filled: boolean;
  /** Animate the stamp landing (first load or newly received stamp). */
  animate: boolean;
  delayMs: number;
  isReward: boolean;
}

/**
 * The collected cookie. Animation settings are captured on mount, so later
 * re-renders (e.g. background refreshes) can never cut a running animation short.
 */
function CollectedCookie({ index, animate, delayMs }: Pick<StampProps, 'index' | 'animate' | 'delayMs'>) {
  const initial = useRef({ animate, delayMs }).current;
  return (
    <div className="absolute inset-0">
      {initial.animate && (
        <span
          className="absolute inset-0 animate-ripple rounded-full border border-butter/70"
          style={{ animationDelay: `${initial.delayMs + 260}ms` }}
          aria-hidden
        />
      )}
      <div
        className={`stamp-cookie absolute inset-[3%] ${initial.animate ? 'animate-stamp-pop' : ''}`}
        style={initial.animate ? { animationDelay: `${initial.delayMs}ms` } : undefined}
      >
        <CookieStamp className="h-full w-full" rotate={index * 47} />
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
            <svg viewBox="0 0 24 24" className="h-[38%] w-[38%] text-cream-100/45">
              <path
                fill="currentColor"
                d="M12 3a9 9 0 1 0 9 9 1.6 1.6 0 0 1-2.1-1.9A2.3 2.3 0 0 1 16 7.4 2 2 0 0 1 13.6 5 1.7 1.7 0 0 1 12 3Zm-3 6.2a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6Zm5.8 4a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4ZM9.4 15a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z"
              />
            </svg>
          ) : (
            <span className="text-[12px] font-medium tabular-nums text-cream-100/35 sm:text-[13px]">{index + 1}</span>
          ))}
      </div>

      {filled && <CollectedCookie index={index} animate={animate} delayMs={delayMs} />}
    </li>
  );
}
