import { OUTCOME_COLORS } from "@/config/chart-colors";

const ITEMS = [
  { key: "answered", label: "Angenommen" },
  { key: "voicemail", label: "Mailbox" },
  { key: "missed", label: "Verpasst" },
] as const;

/** Anteil angenommener/verpasster Anrufe als segmentierter Balken mit Legende und Werten. */
export function OutcomeDistribution({ outcomes }: { outcomes: Record<(typeof ITEMS)[number]["key"], number> }) {
  const total = ITEMS.reduce((s, i) => s + outcomes[i.key], 0);
  if (total === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">Im gewählten Zeitraum wurden keine Anrufe erfasst.</p>;
  }
  return (
    <div className="space-y-4">
      <div className="flex h-4 w-full gap-[3px] overflow-hidden rounded-full" role="img" aria-label="Verteilung der Anrufergebnisse">
        {ITEMS.filter((i) => outcomes[i.key] > 0).map((i) => (
          <div
            key={i.key}
            title={`${i.label}: ${outcomes[i.key]}`}
            style={{ width: `${(outcomes[i.key] / total) * 100}%`, background: OUTCOME_COLORS[i.key] }}
          />
        ))}
      </div>
      <ul className="space-y-2.5">
        {ITEMS.map((i) => (
          <li key={i.key} className="flex items-center gap-2.5 text-[15px]">
            <span className="size-2.5 rounded-full" style={{ background: OUTCOME_COLORS[i.key] }} />
            <span className="flex-1 text-muted-foreground">{i.label}</span>
            <span className="font-medium tabular">{outcomes[i.key]}</span>
            <span className="w-12 text-right text-xs text-muted-foreground tabular">
              {Math.round((outcomes[i.key] / total) * 100)} %
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
