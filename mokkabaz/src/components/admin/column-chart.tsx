"use client";

import { useState } from "react";

/**
 * Einreihiges Säulendiagramm (eine Farbe, keine Legende nötig – der Titel
 * benennt die Reihe). Säulen ≤ 24px, 4px abgerundete Kappe, Haarlinien-Raster,
 * Hover-/Fokus-Tooltip und Tabellenansicht für Barrierefreiheit.
 */
export function ColumnChart({
  title,
  data,
  unit,
  height = 180,
  labelEvery = 1,
}: {
  title: string;
  data: { label: string; longLabel?: string; value: number }[];
  unit: string;
  height?: number;
  labelEvery?: number;
}) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const step = niceStep(max);
  const top = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const peak = data.reduce((best, d, i) => (d.value > data[best].value ? i : best), 0);

  return (
    <figure className="w-full">
      <figcaption className="mb-3 text-sm font-semibold text-espresso-900">{title}</figcaption>
      <div className="relative flex gap-2" style={{ height }}>
        {/* Y-Achse */}
        <div className="relative w-7 shrink-0 text-right text-[0.65rem] text-coffee-800/55 tabular-nums">
          {ticks.map((t) => (
            <span key={t} className="absolute right-0" style={{ bottom: `${(t / top) * 100}%`, transform: "translateY(50%)" }}>
              {t}
            </span>
          ))}
        </div>
        <div className="relative flex-1">
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 h-px bg-sand-300/70" style={{ bottom: `${(t / top) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex items-end gap-[2px]" onMouseLeave={() => setActive(null)}>
            {data.map((d, i) => (
              <button
                key={i}
                type="button"
                className="group relative flex h-full flex-1 items-end justify-center focus:outline-none"
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                aria-label={`${d.longLabel ?? d.label}: ${d.value} ${unit}`}
              >
                <span
                  className="block w-full max-w-6 rounded-t-[4px] bg-chart transition-opacity"
                  style={{
                    height: `${(d.value / top) * 100}%`,
                    minHeight: d.value > 0 ? 2 : 0,
                    opacity: active === null || active === i ? 1 : 0.45,
                  }}
                />
                {i === peak && d.value > 0 && active === null && (
                  <span className="absolute text-[0.65rem] font-semibold text-espresso-900" style={{ bottom: `calc(${(d.value / top) * 100}% + 4px)` }}>
                    {d.value}
                  </span>
                )}
                {active === i && (
                  <span
                    className="pointer-events-none absolute z-10 rounded-xl bg-espresso-900 px-2.5 py-1.5 text-left text-xs whitespace-nowrap text-cream-100 shadow-lift"
                    style={{ bottom: `calc(${(d.value / top) * 100}% + 8px)` }}
                  >
                    <span className="block text-cream-100/65">{d.longLabel ?? d.label}</span>
                    <strong className="tabular-nums">
                      {d.value} {unit}
                    </strong>
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-1.5 ml-9 flex h-4 gap-[2px] text-[0.62rem] text-coffee-800/55" aria-hidden="true">
        {data.map((d, i) => (
          <span key={i} className="relative flex-1">
            {i % labelEvery === 0 && (
              <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{d.label}</span>
            )}
          </span>
        ))}
      </div>
      <details className="mt-3 text-xs text-coffee-800/70">
        <summary className="cursor-pointer select-none">Als Tabelle anzeigen</summary>
        <table className="mt-2 w-full max-w-sm">
          <tbody>
            {data.map((d, i) => (
              <tr key={i} className="border-b border-sand-300/50">
                <td className="py-1">{d.longLabel ?? d.label}</td>
                <td className="py-1 text-right tabular-nums">{d.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

function niceStep(max: number) {
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(raw || 1));
  const n = raw / pow;
  return Math.max(1, (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow);
}
