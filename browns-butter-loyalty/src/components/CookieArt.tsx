import { useId } from 'react';

/** Hand-built SVG illustration of a brown-butter chocolate chunk cookie. */
export function CookieArt({ className = '' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const base = `cookie-base-${uid}`;
  const rim = `cookie-rim-${uid}`;
  const chunk = `cookie-chunk-${uid}`;
  const shadow = `cookie-shadow-${uid}`;
  const crackle = `cookie-crackle-${uid}`;
  const shine = `cookie-shine-${uid}`;

  // Irregular, organic cookie edge
  const edge =
    'M100 14c13 0 21 5 31 7 11 3 22 6 30 15 8 9 9 20 14 30 5 11 11 20 11 33 0 13-6 22-10 33-4 11-6 22-15 30-9 8-20 9-30 14-11 5-20 11-32 11s-21-5-32-9c-11-4-22-6-30-15-8-9-10-20-14-31-4-10-9-20-9-33 0-13 6-23 11-33 5-10 7-21 16-29 9-8 20-9 31-12 10-3 18-11 28-11z';

  const chunks: Array<[number, number, number, number]> = [
    [70, 66, 13, -12],
    [124, 58, 11, 18],
    [146, 102, 12, 40],
    [98, 104, 15, 8],
    [62, 120, 11, -30],
    [116, 146, 13, 22],
    [80, 158, 9, -8],
    [152, 140, 8, 60],
    [104, 36, 7, 0],
    [42, 92, 7, 30],
  ];

  const salt: Array<[number, number]> = [
    [88, 80],
    [136, 82],
    [110, 124],
    [74, 138],
    [134, 124],
    [96, 60],
    [56, 104],
    [140, 160],
  ];

  return (
    <svg viewBox="0 0 200 210" className={className} role="img" aria-label="Brown-Butter-Cookie mit Schokostückchen">
      <defs>
        <radialGradient id={base} cx="42%" cy="38%" r="70%">
          <stop offset="0%" stopColor="#e4b679" />
          <stop offset="45%" stopColor="#c98f52" />
          <stop offset="80%" stopColor="#a86b36" />
          <stop offset="100%" stopColor="#87511f" />
        </radialGradient>
        <radialGradient id={rim} cx="50%" cy="50%" r="52%">
          <stop offset="78%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#5a3214" stopOpacity="0.55" />
        </radialGradient>
        <linearGradient id={chunk} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5b3520" />
          <stop offset="55%" stopColor="#3a1f10" />
          <stop offset="100%" stopColor="#24120a" />
        </linearGradient>
        <radialGradient id={shadow} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#2b1a10" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#2b1a10" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={shine} cx="36%" cy="26%" r="40%">
          <stop offset="0%" stopColor="#fff4dc" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#fff4dc" stopOpacity="0" />
        </radialGradient>
        <filter id={crackle} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" />
          <feColorMatrix
            values="0 0 0 0 0.35  0 0 0 0 0.2  0 0 0 0 0.08  0 0 0 0.55 -0.05"
          />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
      </defs>

      <ellipse cx="102" cy="196" rx="78" ry="10" fill={`url(#${shadow})`} />
      <path d={edge} fill={`url(#${base})`} />
      <path d={edge} filter={`url(#${crackle})`} opacity="0.6" />
      <path d={edge} fill={`url(#${rim})`} />

      {/* Crackle lines */}
      <g stroke="#8c5526" strokeOpacity="0.45" strokeWidth="1.4" fill="none" strokeLinecap="round">
        <path d="M58 84c10-4 18 2 26-2" />
        <path d="M118 88c8 6 16 4 22 10" />
        <path d="M86 132c6 4 14 2 18 8" />
        <path d="M132 118c-4 8 2 14-2 20" />
      </g>

      {chunks.map(([x, y, s, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
          <path
            d={`M${-s} ${-s * 0.3}l${s * 0.6} ${-s * 0.7}l${s * 1.1} ${s * 0.15}l${s * 0.35} ${s * 0.95}l${-s * 0.7} ${s * 0.75}l${-s * 1.05} ${-s * 0.2}z`}
            fill={`url(#${chunk})`}
          />
          <path
            d={`M${-s * 0.55} ${-s * 0.55}l${s * 0.85} ${s * 0.05}`}
            stroke="#a3714a"
            strokeOpacity="0.7"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>
      ))}

      {salt.map(([x, y], i) => (
        <rect
          key={i}
          x={x}
          y={y}
          width="3.4"
          height="2.6"
          rx="0.6"
          fill="#fffaf0"
          opacity="0.9"
          transform={`rotate(${i * 37} ${x} ${y})`}
        />
      ))}

      {/* Soft top highlight */}
      <path d={edge} fill={`url(#${shine})`} />
    </svg>
  );
}
