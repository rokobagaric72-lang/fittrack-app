import { useEffect, useState } from 'react';

interface ProgressBarProps {
  value: number;
  max: number;
  tone?: 'light' | 'dark';
}

export function ProgressBar({ value, max, tone = 'light' }: ProgressBarProps) {
  const pct = Math.round((Math.min(value, max) / max) * 100);
  const [shown, setShown] = useState(0);
  const complete = value >= max;

  useEffect(() => {
    const t = window.setTimeout(() => setShown(pct), 250);
    return () => window.clearTimeout(t);
  }, [pct]);

  const track = tone === 'light' ? 'bg-mist-50/10 ring-mist-50/15' : 'bg-plum-900/[0.06] ring-plum-900/10';

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={`${value} von ${max} Stempeln, ${pct} Prozent`}
      className={`relative h-[6px] w-full overflow-hidden rounded-full ring-1 ring-inset ${track}`}
    >
      <div className={`progress-fill absolute inset-y-0 left-0 rounded-full ${complete ? 'is-complete' : ''}`} style={{ width: `max(${shown}%, ${shown > 0 ? '6px' : '0px'})` }} />
    </div>
  );
}
