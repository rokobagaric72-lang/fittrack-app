import { cn } from "@/lib/cn";

/** Kaffeetasse als Stempel-Symbol */
export function CoffeeCup({ className, steam = false }: { className?: string; steam?: boolean }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("h-6 w-6", className)} aria-hidden="true">
      {steam && (
        <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.8">
          <path d="M15 9c-1.5-1.6 1.5-3 0-5" className="origin-bottom animate-steam" />
          <path d="M20.5 9c-1.5-1.6 1.5-3 0-5" className="origin-bottom animate-steam [animation-delay:0.6s]" />
        </g>
      )}
      <path
        d="M9 14h20v9.5A8.5 8.5 0 0 1 20.5 32h-3A8.5 8.5 0 0 1 9 23.5V14Z"
        fill="currentColor"
      />
      <path d="M29 17h2.2a3.8 3.8 0 0 1 0 7.6H28.5" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M6 34.5h26" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function GiftIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("h-5 w-5", className)} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
      <path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5" />
    </svg>
  );
}
