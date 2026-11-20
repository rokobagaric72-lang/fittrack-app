import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-8 drop-shadow-[0_2px_6px_rgba(0,113,227,0.35)]", className)}>
      <defs>
        <linearGradient id="ap-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5ac8fa" />
          <stop offset="0.55" stopColor="#0a84ff" />
          <stop offset="1" stopColor="#5856d6" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#ap-logo)" />
      <path d="M9.5 22.5 15.2 9.6a.9.9 0 0 1 1.6 0l5.7 12.9" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12.4 17.6h7.2" stroke="white" strokeOpacity="0.85" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className={cn("text-[17px] font-semibold tracking-[-0.02em]", inverted ? "text-white" : "text-foreground")}>
        AuftragPilot
      </span>
    </span>
  );
}
