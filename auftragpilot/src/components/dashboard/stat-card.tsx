import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  href,
  tile = "bg-ios-blue",
  tone = "default",
  className,
}: {
  label: string;
  value: string | number;
  hint?: React.ReactNode;
  icon: LucideIcon;
  href?: string;
  tile?: string;
  tone?: "default" | "warning";
  className?: string;
}) {
  const body = (
    <div
      className={cn(
        "relative flex h-full flex-col overflow-hidden rounded-3xl bg-card p-6 shadow-card transition-all duration-300 ease-out group-hover:-translate-y-0.5 group-hover:shadow-float",
        className,
      )}
    >
      <div className="flex items-center justify-between">
        <span className={cn("inline-flex size-10 items-center justify-center rounded-[12px] text-white shadow-[inset_0_-1px_0_rgba(0,0,0,0.12)]", tile)}>
          <Icon className="size-5" strokeWidth={2.1} />
        </span>
        {href && <ChevronRight className="size-5 text-black/20 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-black/40" />}
      </div>
      <p className="mt-5 text-[15px] font-medium text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-[44px] leading-none font-semibold tracking-[-0.04em] tabular">{value}</p>
      {hint && (
        <p className={cn("mt-2.5 text-[13px]", tone === "warning" ? "font-medium text-[#c4150b]" : "text-muted-foreground")}>{hint}</p>
      )}
    </div>
  );
  return href ? (
    <Link href={href} className="group rounded-3xl focus-visible:ring-4 focus-visible:ring-ring/25 focus-visible:outline-none">
      {body}
    </Link>
  ) : (
    body
  );
}
