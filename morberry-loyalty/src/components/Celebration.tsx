import { useMemo } from 'react';

const COLORS = ['#e2c993', '#d4b26a', '#f6ecd6', '#d9a3e6', '#b896d9', '#ffffff'];

/** Short, restrained confetti burst for the reward unlock. Skipped entirely with reduced motion. */
export function Celebration({ seed }: { seed: number }) {
  const pieces = useMemo(() => {
    let s = seed * 9301 + 49297;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    return Array.from({ length: 34 }, (_, i) => {
      const angle = rnd() * Math.PI * 2;
      const dist = 90 + rnd() * 150;
      return {
        i,
        color: COLORS[i % COLORS.length],
        dx: `${Math.cos(angle) * dist}px`,
        dy: `${Math.sin(angle) * dist * 0.75 + 120}px`,
        rot: `${(rnd() - 0.5) * 720}deg`,
        w: 5 + rnd() * 5,
        h: 3 + rnd() * 4,
        delay: rnd() * 120,
        round: rnd() > 0.6,
      };
    });
  }, [seed]);

  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-visible" aria-hidden>
      <div className="absolute left-1/2 top-[42%]">
        {pieces.map((p) => (
          <span
            key={p.i}
            className="absolute animate-confetti"
            style={
              {
                width: p.w,
                height: p.h,
                background: p.color,
                borderRadius: p.round ? '50%' : 1.5,
                animationDelay: `${p.delay}ms`,
                '--dx': p.dx,
                '--dy': p.dy,
                '--rot': p.rot,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
