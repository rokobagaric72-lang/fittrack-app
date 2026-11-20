import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  eyebrow?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0 space-y-1.5">
        {eyebrow && <p className="text-[13px] font-semibold text-muted-foreground">{eyebrow}</p>}
        <h1 className="text-[32px] leading-[1.1] font-bold tracking-[-0.03em] sm:text-[40px]">{title}</h1>
        {description && <p className="max-w-2xl text-[17px] leading-snug text-muted-foreground text-balance">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
