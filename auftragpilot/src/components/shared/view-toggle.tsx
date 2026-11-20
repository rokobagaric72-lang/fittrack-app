import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { segmentedActive, segmentedIdle, segmentedItem, segmentedTrack } from "./segmented";

export function ViewToggle({
  basePath,
  active,
  params,
  views,
}: {
  basePath: string;
  active: string;
  params: Record<string, string | string[] | undefined>;
  views: { key: string; label: string; icon: LucideIcon }[];
}) {
  return (
    <nav aria-label="Ansicht" className={segmentedTrack}>
      {views.map(({ key, label, icon: Icon }) => {
        const sp = new URLSearchParams();
        for (const [k, v] of Object.entries(params)) if (typeof v === "string" && k !== "ansicht" && k !== "seite") sp.set(k, v);
        sp.set("ansicht", key);
        return (
          <Link
            key={key}
            href={`${basePath}?${sp.toString()}`}
            aria-current={active === key ? "true" : undefined}
            className={cn(segmentedItem, active === key ? segmentedActive : segmentedIdle)}
          >
            <Icon className="size-4" /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
