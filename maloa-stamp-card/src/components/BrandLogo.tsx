import { MONOGRAM, SUBLINE, WORDMARK } from './brandPaths';

interface BrandLogoProps {
  /** Breite der Wortmarke in rem */
  width?: number;
  showSubline?: boolean;
  className?: string;
}

/** Original MA’LOA Wortmarke „ma’loa“ (optional mit „HAWAIIAN POKÉ BOWL“). */
export function BrandLogo({ width = 10, showSubline = true, className = '' }: BrandLogoProps) {
  const height = showSubline ? SUBLINE.y + SUBLINE.height : WORDMARK.height;
  return (
    <svg
      viewBox={`0 0 ${WORDMARK.width} ${height}`}
      style={{ width: `${width}rem` }}
      className={`block h-auto fill-current text-sand ${className}`}
      role="img"
      aria-label="MA’LOA Hawaiian Poké Bowl"
    >
      <path d={WORDMARK.d} />
      {showSubline && (
        <path d={SUBLINE.d} transform={`translate(${SUBLINE.x} ${SUBLINE.y})`} className="opacity-70" />
      )}
    </svg>
  );
}

/** Rundes MA’LOA Monogramm „m“. */
export function BrandMonogram({ className = '' }: { className?: string }) {
  const size = 1182; // Originalgröße des runden Logos
  const scale = 0.5;
  const x = (size - MONOGRAM.width * scale) / 2;
  const y = (size - MONOGRAM.height * scale) / 2;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className={className} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={size / 2} className="fill-sand" />
      <path d={MONOGRAM.d} transform={`translate(${x} ${y}) scale(${scale})`} className="fill-lagoon-700" />
    </svg>
  );
}
