import { useEffect, useState } from 'react';

interface ProgressBarProps {
  value: number; // 0 … 100
  label: string;
}

/** Fortschrittsbalken, der beim Öffnen sanft von 0 auf den Wert läuft. */
export function ProgressBar({ value, label }: ProgressBarProps) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const t = window.setTimeout(() => setShown(value), 650);
    return () => window.clearTimeout(t);
  }, [value]);

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      aria-valuetext={`${value} Prozent`}
      className="relative h-2 w-full overflow-hidden rounded-full bg-white/10 shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)]"
    >
      <div
        className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-foam/80 to-sand shadow-[0_0_14px_rgba(168,227,212,0.65)] transition-[width] duration-[1400ms] ease-apple"
        style={{ width: `${shown}%`, minWidth: shown > 0 ? '0.5rem' : 0 }}
      >
        <span className="progress-shimmer absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/70 to-transparent" />
      </div>
    </div>
  );
}
