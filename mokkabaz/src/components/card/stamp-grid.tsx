"use client";
import { cn } from "@/lib/cn";
import { CoffeeCup, GiftIcon } from "./coffee-cup";

/**
 * Raster der Stempel. Neu hinzugekommene Stempel (Index >= animateFrom)
 * werden mit einer "Stempel-Animation" eingeblendet.
 */
export function StampGrid({
  stamps,
  required,
  animateFrom,
  tone = "dark",
  size = "md",
}: {
  stamps: number;
  required: number;
  animateFrom?: number | null;
  tone?: "dark" | "light";
  size?: "sm" | "md";
}) {
  const total = Math.max(1, required);
  const filled = Math.min(stamps, total);
  const cols = total <= 6 ? total : total % 5 === 0 || total > 12 ? 5 : total % 4 === 0 ? 4 : total % 6 === 0 ? 6 : 5;

  return (
    <div
      className="grid gap-2.5 sm:gap-3"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      role="img"
      aria-label={`${filled} von ${total} Stempeln gesammelt`}
    >
      {Array.from({ length: total }, (_, i) => {
        const isFilled = i < filled;
        const isLast = i === total - 1;
        const isNew = isFilled && animateFrom != null && i >= animateFrom;
        return (
          <div
            key={i}
            className={cn(
              "relative flex aspect-square items-center justify-center rounded-full",
              size === "sm" ? "max-w-12" : "max-w-16",
              isFilled
                ? tone === "dark"
                  ? "bg-gradient-to-br from-gold-400 to-latte-500 text-espresso-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_6px_14px_-6px_rgba(0,0,0,0.6)]"
                  : "bg-espresso-900 text-gold-400"
                : tone === "dark"
                  ? "border border-dashed border-cream-100/25 text-cream-100/25"
                  : "border border-dashed border-sand-400 text-sand-400",
              isNew && "animate-stamp-in",
            )}
            style={isNew ? { animationDelay: `${(i - (animateFrom ?? 0)) * 180 + 150}ms` } : undefined}
          >
            {isLast && !isFilled ? (
              <GiftIcon className={size === "sm" ? "h-4 w-4" : "h-5 w-5 sm:h-6 sm:w-6"} />
            ) : isFilled ? (
              <CoffeeCup className={size === "sm" ? "h-5 w-5" : "h-6 w-6 sm:h-7 sm:w-7"} steam={isNew} />
            ) : (
              <span className="text-[0.7rem] font-semibold tabular-nums">{i + 1}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
