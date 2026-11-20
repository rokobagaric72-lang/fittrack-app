import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-3xl bg-card px-6 py-16 text-center shadow-card", className)}>
      <span className="mb-5 inline-flex size-16 items-center justify-center rounded-[20px] bg-gradient-to-br from-[#5ac8fa] to-[#0a84ff] text-white shadow-[0_8px_24px_-6px_rgba(10,132,255,0.55)]">
        <Icon className="size-7" strokeWidth={2} />
      </span>
      <h3 className="text-[22px] font-semibold tracking-[-0.02em]">{title}</h3>
      {description && <p className="mt-2 max-w-md text-[15px] leading-relaxed text-muted-foreground text-balance">{description}</p>}
      {action && <div className="mt-7">{action}</div>}
    </div>
  );
}
