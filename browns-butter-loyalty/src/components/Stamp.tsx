import { Monogram } from './BrandLogo';

interface StampProps {
  index: number;
  filled: boolean;
  /** Animate the stamp landing (first load or newly received stamp). */
  animate: boolean;
  delayMs: number;
  isReward: boolean;
}

export function Stamp({ index, filled, animate, delayMs, isReward }: StampProps) {
  const label = filled ? `Stamp ${index + 1}: collected` : `Stamp ${index + 1}: empty`;

  return (
    <li className="relative aspect-square" aria-label={label}>
      {/* Empty frosted slot (always rendered underneath) */}
      <div className="stamp-slot absolute inset-0 flex items-center justify-center rounded-full">
        {!filled &&
          (isReward ? (
            <svg viewBox="0 0 24 24" className="h-[38%] w-[38%] text-cream-100/45" aria-hidden>
              <path
                fill="currentColor"
                d="M12 3a9 9 0 1 0 9 9 1.6 1.6 0 0 1-2.1-1.9A2.3 2.3 0 0 1 16 7.4 2 2 0 0 1 13.6 5 1.7 1.7 0 0 1 12 3Zm-3 6.2a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6Zm5.8 4a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4ZM9.4 15a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z"
              />
            </svg>
          ) : (
            <span className="font-display text-[13px] font-medium text-cream-100/35 sm:text-sm">
              {index + 1}
            </span>
          ))}
      </div>

      {filled && (
        <div className="absolute inset-0">
          {animate && (
            <span
              className="absolute inset-0 animate-ripple rounded-full border border-butter/70"
              style={{ animationDelay: `${delayMs + 260}ms` }}
              aria-hidden
            />
          )}
          <div
            className={`stamp-filled absolute inset-0 flex items-center justify-center rounded-full ${
              animate ? 'animate-stamp-pop' : ''
            }`}
            style={animate ? { animationDelay: `${delayMs}ms` } : undefined}
          >
            <span className="stamp-ring absolute inset-[9%] rounded-full" aria-hidden />
            <Monogram className="relative text-[12px] text-cream-50/95 drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)] sm:text-[14px]" />
          </div>
        </div>
      )}
    </li>
  );
}
