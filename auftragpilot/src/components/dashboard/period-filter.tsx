import Link from "next/link";
import { PERIODS, type PeriodKey } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { segmentedActive, segmentedIdle, segmentedItem, segmentedTrack } from "@/components/shared/segmented";

export function PeriodFilter({ active, basePath }: { active: PeriodKey; basePath: string }) {
  return (
    <nav aria-label="Zeitraum" className={segmentedTrack}>
      {(Object.keys(PERIODS) as PeriodKey[]).map((key) => (
        <Link
          key={key}
          href={`${basePath}?zeitraum=${key}`}
          aria-current={active === key ? "true" : undefined}
          className={cn(segmentedItem, active === key ? segmentedActive : segmentedIdle)}
        >
          {PERIODS[key].label}
        </Link>
      ))}
    </nav>
  );
}
