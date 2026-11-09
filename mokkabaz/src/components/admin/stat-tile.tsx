import { cn } from "@/lib/cn";

export function StatTile({
  label,
  value,
  hint,
  tone = "light",
}: {
  label: string;
  value: number | string;
  hint?: string;
  tone?: "light" | "dark";
}) {
  return (
    <div
      className={cn(
        "rounded-3xl p-5 ring-1",
        tone === "dark" ? "bg-espresso-900 text-cream-100 ring-espresso-900" : "bg-cream-50 shadow-soft ring-sand-300/60",
      )}
    >
      <div className={cn("text-xs font-semibold", tone === "dark" ? "text-cream-100/60" : "text-coffee-800/60")}>{label}</div>
      <div className="mt-1 font-display text-4xl leading-none font-semibold tabular-nums">
        {typeof value === "number" ? value.toLocaleString("de-DE") : value}
      </div>
      {hint && <div className={cn("mt-2 text-xs", tone === "dark" ? "text-cream-100/55" : "text-coffee-800/55")}>{hint}</div>}
    </div>
  );
}
