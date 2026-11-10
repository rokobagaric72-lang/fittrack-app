import { useEffect, useState } from 'react';

interface ProgressBarProps {
  value: number;
  max: number;
  tone?: 'light' | 'dark';
}

export function ProgressBar({ value, max, tone = 'light' }: ProgressBarProps) {
  const pct = Math.round((Math.min(value, max) / max) * 100);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const t = window.setTimeout(() => setShown(pct), 450);
    return () => window.clearTimeout(t);
  }, [pct]);

  const track = tone === 'light' ? 'bg-cream-50/12 ring-cream-50/15' : 'bg-cocoa-900/8 ring-cocoa-900/10';

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={`${value} von ${max} Stempeln, ${pct} Prozent`}
      className={`relative h-[7px] w-full overflow-hidden rounded-full ring-1 ring-inset ${track}`}
    >
      <div
        className="progress-fill absolute inset-y-0 left-0 rounded-full"
        style={{ width: `max(${shown}%, ${shown > 0 ? '7px' : '0px'})` }}
      />
    </div>
  );
}
