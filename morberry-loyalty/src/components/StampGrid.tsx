import { useEffect, useRef } from 'react';
import { Stamp } from './Stamp';

interface StampGridProps {
  stamps: number;
  total: number;
}

export function StampGrid({ stamps, total }: StampGridProps) {
  // Remember how many stamps were already on screen, so only new ones animate in.
  const shown = useRef<number | null>(null);
  const isFirstPaint = shown.current === null;
  const previous = shown.current ?? 0;

  useEffect(() => {
    shown.current = stamps;
  }, [stamps]);

  const cols = total <= 10 ? 5 : 6;

  return (
    <ol
      className="grid gap-3 sm:gap-4"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      aria-label={`${stamps} von ${total} Stempeln gesammelt`}
    >
      {Array.from({ length: total }, (_, i) => {
        const filled = i < stamps;
        const delay = isFirstPaint ? 650 + i * 90 : Math.max(0, i - previous) * 140;
        return (
          <Stamp
            key={i}
            index={i}
            filled={filled}
            animate={filled && i >= previous}
            delayMs={delay}
            isReward={i === total - 1}
          />
        );
      })}
    </ol>
  );
}
