import { cn } from "@/lib/cn";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-[var(--radius-card)] bg-cream-50 p-5 shadow-soft ring-1 ring-sand-300/60 sm:p-6", className)}
      {...props}
    />
  );
}

export function SectionTitle({
  eyebrow,
  title,
  action,
  className,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex items-end justify-between gap-3", className)}>
      <div>
        {eyebrow && (
          <div className="mb-1 text-[0.68rem] font-semibold tracking-[0.22em] text-caramel-600 uppercase">{eyebrow}</div>
        )}
        <h2 className="font-display text-2xl leading-tight font-semibold text-espresso-900">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: "neutral" | "gold" | "success" | "danger" | "dark" | "moss";
  className?: string;
  children: React.ReactNode;
}) {
  const tones = {
    neutral: "bg-cream-200 text-coffee-800",
    gold: "bg-gold-400/25 text-caramel-700",
    success: "bg-success-600/12 text-success-600",
    danger: "bg-danger-600/12 text-danger-600",
    dark: "bg-espresso-900 text-cream-100",
    moss: "bg-moss-600/15 text-moss-600",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function EmptyState({ title, text, icon }: { title: string; text?: string; icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-sand-300 px-6 py-10 text-center">
      {icon && <div className="text-latte-500">{icon}</div>}
      <div className="font-display text-lg font-semibold">{title}</div>
      {text && <p className="max-w-xs text-sm text-coffee-800/70">{text}</p>}
    </div>
  );
}
