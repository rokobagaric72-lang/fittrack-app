import { useId } from 'react';

/** Irregular, organic cookie outline (smoothed polygon), viewBox 0 0 48 48. */
const WOBBLE = [0.9, -0.5, 0.6, -0.9, 0.8, -0.3, 0.7, -0.8, 0.4, -0.6, 0.9, -0.4, 0.5, -0.9, 0.6, -0.2];
function cookieEdge(r = 20.5, cx = 24, cy = 24) {
  const pts = WOBBLE.map((w, i) => {
    const a = (i / WOBBLE.length) * Math.PI * 2;
    return [cx + Math.cos(a) * (r + w), cy + Math.sin(a) * (r + w)];
  });
  const mid = (p: number[], q: number[]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const start = mid(pts[pts.length - 1], pts[0]);
  let d = `M${start[0].toFixed(2)} ${start[1].toFixed(2)}`;
  pts.forEach((p, i) => {
    const m = mid(p, pts[(i + 1) % pts.length]);
    d += `Q${p[0].toFixed(2)} ${p[1].toFixed(2)} ${m[0].toFixed(2)} ${m[1].toFixed(2)}`;
  });
  return `${d}Z`;
}
const EDGE = cookieEdge();

// Chocolate chunks: x, y, size, rotation
const CHUNKS: Array<[number, number, number, number]> = [
  [16, 17, 3.6, -12],
  [29, 14.5, 3, 20],
  [33, 27, 3.4, 45],
  [22, 27, 4, 8],
  [15, 32, 2.8, -30],
  [27, 36, 3.2, 15],
];
const SALT: Array<[number, number]> = [
  [21, 20],
  [31, 21],
  [26, 31],
  [19, 37],
];

/** Small brown-butter chocolate chunk cookie used as a collected stamp. */
export function CookieStamp({ className = '', rotate = 0 }: { className?: string; rotate?: number }) {
  const uid = useId().replace(/:/g, '');
  const base = `cs-base-${uid}`;
  const rim = `cs-rim-${uid}`;
  const chunk = `cs-chunk-${uid}`;
  const shine = `cs-shine-${uid}`;

  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <defs>
        <radialGradient id={base} cx="40%" cy="36%" r="68%">
          <stop offset="0%" stopColor="#ebc289" />
          <stop offset="45%" stopColor="#cf9455" />
          <stop offset="82%" stopColor="#a96b35" />
          <stop offset="100%" stopColor="#87511f" />
        </radialGradient>
        <radialGradient id={rim} cx="50%" cy="50%" r="52%">
          <stop offset="76%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#5a3214" stopOpacity="0.6" />
        </radialGradient>
        <linearGradient id={chunk} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5e3720" />
          <stop offset="60%" stopColor="#3a1f10" />
          <stop offset="100%" stopColor="#22110a" />
        </linearGradient>
        <radialGradient id={shine} cx="34%" cy="26%" r="42%">
          <stop offset="0%" stopColor="#fff4dc" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#fff4dc" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform={`rotate(${rotate} 24 24)`}>
        <path d={EDGE} fill={`url(#${base})`} />
        <path d={EDGE} fill={`url(#${rim})`} />
        <g stroke="#8c5526" strokeOpacity="0.45" strokeWidth="0.7" fill="none" strokeLinecap="round">
          <path d="M12 23c3-1 5 1 7 0" />
          <path d="M28 21c2 1.5 4 1 5.5 2.5" />
          <path d="M20 33c2 1 3.5.4 5 2" />
        </g>
        {CHUNKS.map(([x, y, s, r], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
            <path
              d={`M${-s} ${-s * 0.3}l${s * 0.6} ${-s * 0.7}l${s * 1.1} ${s * 0.15}l${s * 0.35} ${s * 0.95}l${-s * 0.7} ${s * 0.75}l${-s * 1.05} ${-s * 0.2}z`}
              fill={`url(#${chunk})`}
            />
            <path d={`M${-s * 0.5} ${-s * 0.5}l${s * 0.8} ${s * 0.05}`} stroke="#a3714a" strokeOpacity="0.8" strokeWidth="0.6" strokeLinecap="round" />
          </g>
        ))}
        {SALT.map(([x, y], i) => (
          <rect key={i} x={x} y={y} width="1.1" height="0.85" rx="0.2" fill="#fffaf0" opacity="0.9" transform={`rotate(${i * 37} ${x} ${y})`} />
        ))}
        <path d={EDGE} fill={`url(#${shine})`} />
      </g>
    </svg>
  );
}
