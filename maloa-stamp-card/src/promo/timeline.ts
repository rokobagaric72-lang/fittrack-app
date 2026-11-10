import type { CSSProperties } from 'react';

export const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

/** Baut einen CSS-`animation`-Eintrag mit absoluter Startzeit (Sekunden). */
export function a(
  name: string,
  duration: number,
  start: number,
  opts: { fill?: string; ease?: string; iter?: string } = {},
) {
  return `${name} ${duration}s ${opts.ease ?? EASE} ${start}s ${opts.iter ?? '1'} ${opts.fill ?? 'both'}`;
}

export function anim(...entries: string[]): CSSProperties {
  return { animation: entries.join(', ') };
}
