import { useEffect, useRef } from 'react';
import { Stamp } from './Stamp';

interface StampGridProps {
  stamps: number;
  total: number;
}

export function StampGrid({ stamps, total }: StampGridProps) {
  // Track what was already shown, so only new stamps animate in.
  const seen = useRef(0);
  const firstRender = useRef(true);
  const previous = seen.current;

  useEffect(() => {
    seen.current = stamps;
    firstRender.current = false;
  }, [stamps]);

  const cols = total <= 10 ? 5 : 6;

  return (
    <ol
      className="grid gap-x-3 gap-y-3 sm:gap-x-4 sm:gap-y-4"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      aria-label={`${stamps} von ${total} Stempeln gesammelt`}
    >
      {Array.from({ length: total }, (_, i) => {
        const filled = i < stamps;
        const isNew = filled && i >= previous;
        const delay = firstRender.current ? 650 + i * 90 : (i - previous) * 140;
        return (
          <Stamp
            key={i}
            index={i}
            filled={filled}
            animate={isNew}
            delayMs={delay}
            isReward={i === total - 1}
          />
        );
      })}
    </ol>
  );
}
