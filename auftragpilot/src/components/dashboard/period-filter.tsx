import Link from "next/link";
import { PERIODS, type PeriodKey } from "@/lib/dates";
import { cn } from "@/lib/utils";

export function PeriodFilter({ active, basePath }: { active: PeriodKey; basePath: string }) {
  return (
    <nav aria-label="Zeitraum" className="inline-flex rounded-lg bg-muted p-[3px]">
      {(Object.keys(PERIODS) as PeriodKey[]).map((key) => (
        <Link
          key={key}
          href={`${basePath}?zeitraum=${key}`}
          aria-current={active === key ? "true" : undefined}
          className={cn(
            "rounded-md px-3 py-1 text-sm font-medium transition-colors",
            active === key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {PERIODS[key].label}
        </Link>
      ))}
    </nav>
  );
}
