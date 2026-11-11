import { useId } from 'react';

// Toppings, laid out on a 100×100 canvas (bowl seen from above).
const BANANAS: Array<[number, number]> = [
  [27, 37],
  [23, 52],
  [28, 67],
];
const STRAWBERRIES: Array<[number, number, number]> = [
  [71, 35, 25],
  [77, 51, 80],
  [70, 67, 140],
];
const BLUEBERRIES: Array<[number, number]> = [
  [44, 23],
  [56, 21],
  [50, 32],
];
const GRANOLA: Array<[number, number, number, number]> = [
  [42, 46, 20, 0],
  [50, 44, -15, 1],
  [57, 48, 40, 2],
  [45, 54, -30, 2],
  [53, 55, 10, 0],
  [60, 57, 60, 1],
  [41, 62, 35, 1],
  [49, 64, -20, 2],
  [56, 66, 15, 0],
  [46, 73, 50, 0],
  [54, 75, -40, 1],
  [38, 54, 70, 2],
];
const GRANOLA_COLORS = ['#c9944f', '#e0b877', '#a9743a'];
const COCONUT: Array<[number, number, number]> = [
  [36, 44, 30],
  [63, 42, -40],
  [61, 72, 20],
  [39, 76, -25],
  [50, 82, 5],
];

interface AcaiBowlProps {
  className?: string;
  /** Rotation in degrees, so neighbouring stamps do not look identical. */
  rotate?: number;
  title?: string;
}

/** Hand-built illustration of an açaí bowl with banana, strawberry, blueberry and granola. */
export function AcaiBowl({ className = '', rotate = 0, title }: AcaiBowlProps) {
  const uid = useId().replace(/:/g, '');
  const id = (name: string) => `bowl-${name}-${uid}`;

  return (
    <svg viewBox="0 0 100 100" className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <linearGradient id={id('rim')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#f1e8f7" />
          <stop offset="100%" stopColor="#cbb7dc" />
        </linearGradient>
        <radialGradient id={id('acai')} cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#8f52b8" />
          <stop offset="50%" stopColor="#5f2c88" />
          <stop offset="100%" stopColor="#35164f" />
        </radialGradient>
        <radialGradient id={id('berry')} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#5b62b5" />
          <stop offset="100%" stopColor="#23234f" />
        </radialGradient>
        <radialGradient id={id('straw')} cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#ffd3cf" />
          <stop offset="45%" stopColor="#f2696f" />
          <stop offset="100%" stopColor="#d2303f" />
        </radialGradient>
        <radialGradient id={id('shine')} cx="32%" cy="24%" r="45%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g transform={`rotate(${rotate} 50 50)`}>
        {/* bowl */}
        <circle cx="50" cy="50" r="48" fill={`url(#${id('rim')})`} />
        <circle cx="50" cy="50" r="42.5" fill="#2a1140" opacity="0.55" />
        <circle cx="50" cy="50.6" r="41" fill={`url(#${id('acai')})`} />
        <path d="M22 44c8-12 22-18 36-14M30 70c10 8 26 8 36-2" stroke="#a66fcf" strokeOpacity="0.35" strokeWidth="2.2" fill="none" strokeLinecap="round" />

        {GRANOLA.map(([x, y, r, c], i) => (
          <rect key={`g${i}`} x={x - 3.2} y={y - 2.2} width="6.4" height="4.4" rx="1.6" fill={GRANOLA_COLORS[c]} transform={`rotate(${r} ${x} ${y})`} />
        ))}
        {COCONUT.map(([x, y, r], i) => (
          <rect key={`c${i}`} x={x - 2.6} y={y - 0.7} width="5.2" height="1.4" rx="0.7" fill="#fffdf7" opacity="0.95" transform={`rotate(${r} ${x} ${y})`} />
        ))}

        {BANANAS.map(([x, y], i) => (
          <g key={`b${i}`}>
            <circle cx={x} cy={y} r="8" fill="#f8e7a8" stroke="#e2c56c" strokeWidth="0.9" />
            <circle cx={x} cy={y} r="3" fill="#efd688" />
            <circle cx={x - 1} cy={y - 0.8} r="0.55" fill="#a8843c" />
            <circle cx={x + 1.1} cy={y - 0.3} r="0.55" fill="#a8843c" />
            <circle cx={x} cy={y + 1.2} r="0.55" fill="#a8843c" />
          </g>
        ))}

        {STRAWBERRIES.map(([x, y, r], i) => (
          <g key={`s${i}`} transform={`translate(${x} ${y}) rotate(${r})`}>
            <path d="M0 -8.5C5 -8.5 7.5 -4.5 6.5 0.5C5.6 5 2.6 8.5 0 8.5C-2.6 8.5 -5.6 5 -6.5 0.5C-7.5 -4.5 -5 -8.5 0 -8.5Z" fill={`url(#${id('straw')})`} stroke="#c22a3a" strokeWidth="0.7" />
            <path d="M0 -4.5C1.6 -2 1.6 2.5 0 5C-1.6 2.5 -1.6 -2 0 -4.5Z" fill="#fff1ee" opacity="0.85" />
          </g>
        ))}

        {BLUEBERRIES.map(([x, y], i) => (
          <g key={`bl${i}`}>
            <circle cx={x} cy={y} r="5.2" fill={`url(#${id('berry')})`} />
            <circle cx={x + 0.6} cy={y + 0.6} r="1.5" fill="#16163a" opacity="0.7" />
            <circle cx={x - 1.7} cy={y - 1.8} r="1" fill="#ffffff" opacity="0.45" />
          </g>
        ))}

        <circle cx="50" cy="50" r="48" fill={`url(#${id('shine')})`} />
      </g>
    </svg>
  );
}
