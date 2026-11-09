import { cn } from "@/lib/cn";

/** Kaffeebohne als Bildmarke */
export function BeanMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("h-7 w-7", className)}>
      <ellipse cx="16" cy="16" rx="10.5" ry="14" transform="rotate(35 16 16)" fill="currentColor" />
      <path
        d="M9.2 24.6c4.2-2.4 4.6-6.2 6.6-9.4 1.9-3 4.6-4.8 7-7.6"
        transform="rotate(0 16 16)"
        stroke="var(--color-cream-100)"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
        opacity="0.9"
      />
    </svg>
  );
}

export function Logo({
  className,
  tone = "dark",
  subline = true,
}: {
  className?: string;
  tone?: "dark" | "light";
  subline?: boolean;
}) {
  const color = tone === "dark" ? "text-espresso-900" : "text-cream-100";
  return (
    <div className={cn("flex items-center gap-2.5", color, className)}>
      <BeanMark className={tone === "dark" ? "text-caramel-700" : "text-gold-400"} />
      <div className="leading-none">
        <div className="brand-wordmark text-[1.35rem]">MOKKABAZ</div>
        {subline && (
          <div className="mt-1 text-[0.6rem] font-semibold tracking-[0.3em] uppercase opacity-60">
            Café · Groß-Gerau
          </div>
        )}
      </div>
    </div>
  );
}
