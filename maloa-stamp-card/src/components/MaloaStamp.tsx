import { useId } from 'react';
import { MONOGRAM } from './brandPaths';

/**
 * Digitaler Premium-Stempel: doppelter Ring, umlaufender Schriftzug,
 * Bowl mit Blatt im Zentrum und eine feine Tinten-Textur.
 */
const MONOGRAM_SCALE = 22 / MONOGRAM.width;

export function MaloaStamp({ number, animate = true }: { number: number; animate?: boolean }) {
  const uid = useId().replace(/:/g, '');
  const ringId = `ring-${uid}`;
  const inkId = `ink-${uid}`;
  const label = String(number).padStart(2, '0');

  return (
    <svg
      viewBox="0 0 100 100"
      className={`relative z-[1] h-[86%] w-[86%] text-lagoon-700 ${animate ? 'stamp-press' : '-rotate-[8deg]'}`}
      aria-hidden="true"
    >
      <defs>
        <path id={ringId} d="M50 50 m-33 0 a33 33 0 1 1 66 0 a33 33 0 1 1 -66 0" />
        {/* leichte Unregelmäßigkeit wie bei echter Stempelfarbe */}
        <filter id={inkId} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="0.9" result="displaced" />
          <feColorMatrix
            in="noise"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.7 1.25"
            result="speckle"
          />
          <feComposite in="displaced" in2="speckle" operator="in" />
        </filter>
      </defs>

      <g filter={`url(#${inkId})`} fill="none" stroke="currentColor" opacity="0.95">
        <circle cx="50" cy="50" r="46" strokeWidth="3" />
        <circle cx="50" cy="50" r="41.5" strokeWidth="0.9" />
        <circle cx="50" cy="50" r="24.5" strokeWidth="0.9" />

        <text
          fill="currentColor"
          stroke="none"
          fontSize="7.4"
          fontWeight="700"
          style={{ fontFamily: 'inherit' }}
        >
          <textPath href={`#${ringId}`} startOffset="0" textLength="204" lengthAdjust="spacing">
            MA’LOA • ALOHA • POKÉ • MAHALO •
          </textPath>
        </text>

        {/* Original MA’LOA Monogramm */}
        <path
          d={MONOGRAM.d}
          transform={`translate(${50 - (MONOGRAM.width * MONOGRAM_SCALE) / 2} 37) scale(${MONOGRAM_SCALE})`}
          fill="currentColor"
          stroke="none"
        />

        <text
          x="50"
          y="68.5"
          textAnchor="middle"
          fill="currentColor"
          stroke="none"
          fontSize="5.2"
          fontWeight="700"
          letterSpacing="1.2"
          style={{ fontFamily: 'inherit' }}
        >
          NO.{label}
        </text>
      </g>
    </svg>
  );
}
