import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-8", className)}>
      <rect width="32" height="32" rx="8" fill="currentColor" className="text-primary" />
      <path d="M9 22.5 15.2 8.8a.9.9 0 0 1 1.6 0L23 22.5" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 17.5h8" stroke="oklch(0.78 0.09 195)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className={inverted ? "[&_rect]:fill-white/10" : undefined} />
      <span className={cn("text-[15px] font-semibold tracking-tight", inverted ? "text-white" : "text-foreground")}>
        AuftragPilot <span className={inverted ? "text-[oklch(0.8_0.08_195)]" : "text-brand-accent"}>AI</span>
      </span>
    </span>
  );
}
