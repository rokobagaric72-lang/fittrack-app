import { useId } from 'react';

/**
 * Digitaler Premium-Stempel: doppelter Ring, umlaufender Schriftzug,
 * Bowl mit Blatt im Zentrum und eine feine Tinten-Textur.
 */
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

        {/* Bowl */}
        <path d="M39 48h22a11 11 0 0 1-22 0Z" strokeWidth="2.2" strokeLinejoin="round" />
        {/* Blätter */}
        <path d="M49.5 45.6c-3.7-2.2-4.5-7-1.9-10.7 3.9 1.8 5.2 6.8 1.9 10.7Z" fill="currentColor" stroke="none" />
        <path d="M51 45.8c.9-3.1 3.9-4.8 7.1-4.2-.8 3.1-3.7 5-7.1 4.2Z" fill="currentColor" stroke="none" opacity="0.7" />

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
