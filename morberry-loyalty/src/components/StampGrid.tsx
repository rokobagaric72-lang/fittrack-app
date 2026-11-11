import { useEffect, useRef } from 'react';
import { Stamp } from './Stamp';

interface StampGridProps {
  stamps: number;
  total: number;
  round: number;
}

export function StampGrid({ stamps, total, round }: StampGridProps) {
  // What was already on screen in this round — only stamps beyond it animate in.
  const shown = useRef<{ round: number; stamps: number } | null>(null);
  const isFirstPaint = shown.current === null;
  const previous = shown.current && shown.current.round === round ? shown.current.stamps : 0;

  useEffect(() => {
    shown.current = { round, stamps };
  }, [round, stamps]);

  const cols = total <= 10 ? 5 : 6;

  return (
    <ol
      className="grid gap-3 sm:gap-4"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      aria-label={`${stamps} von ${total} Stempeln gesammelt`}
    >
      {Array.from({ length: total }, (_, i) => {
        const filled = i < stamps;
        const isNew = filled && i >= previous;
        return (
          <Stamp
            key={`${round}-${i}`}
            index={i}
            filled={filled}
            animate={isNew}
            flash={isNew && !isFirstPaint}
            delayMs={isFirstPaint ? 450 + i * 70 : Math.max(0, i - previous) * 160}
            isReward={i === total - 1}
          />
        );
      })}
    </ol>
  );
}
