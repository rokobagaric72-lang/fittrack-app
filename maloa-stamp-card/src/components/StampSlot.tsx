import { Gift } from 'lucide-react';
import type { Stamp } from '../types/loyalty';
import { MaloaStamp } from './MaloaStamp';

interface StampSlotProps {
  stamp: Stamp;
  total: number;
  selected: boolean;
  onSelect: (position: number) => void;
}

/**
 * Ein einzelnes Stempelfeld. Antippen zeigt nur Details an –
 * es vergibt oder entfernt niemals Stempel.
 */
export function StampSlot({ stamp, total, selected, onSelect }: StampSlotProps) {
  const isFilled = stamp.status === 'stamped';
  const isRewardSlot = stamp.position === total;

  const label = isFilled
    ? `Stempel ${stamp.position} von ${total}: gesammelt`
    : isRewardSlot
      ? `Feld ${stamp.position} von ${total}: deine Gratis-Bowl`
      : `Feld ${stamp.position} von ${total}: noch offen`;

  const variant = isFilled ? 'slot-filled' : isRewardSlot ? 'slot-empty slot-reward' : 'slot-empty';

  return (
    <li className="list-none">
      <button
        type="button"
        className={`slot ${variant}`}
        aria-label={label}
        aria-pressed={selected}
        onClick={() => onSelect(stamp.position)}
      >
        {isFilled ? (
          <>
            <span className="glow-pulse pointer-events-none absolute -inset-1 rounded-full bg-foam/25 blur-md" aria-hidden="true" />
            <MaloaStamp number={stamp.position} />
          </>
        ) : isRewardSlot ? (
          <Gift className="h-[36%] w-[36%] text-coral/90" strokeWidth={1.6} aria-hidden="true" />
        ) : (
          <span className="tabular text-[clamp(0.8rem,3.4vw,1rem)] font-medium text-sand/45" aria-hidden="true">
            {stamp.position}
          </span>
        )}
      </button>
    </li>
  );
}
