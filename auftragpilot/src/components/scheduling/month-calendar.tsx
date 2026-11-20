import Link from "next/link";
import { tz } from "@date-fns/tz";
import { addDays, format, isSameMonth } from "date-fns";
import { de } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dayKey, formatTime } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { AppointmentRow } from "@/server/queries/scheduling";

const STATUS_STYLE: Record<string, string> = {
  proposed: "border-l-warning bg-warning/10",
  confirmed: "border-l-success bg-success/10",
  completed: "border-l-muted-foreground/40 bg-muted text-muted-foreground",
  cancelled: "border-l-destructive/60 bg-destructive/5 text-muted-foreground line-through",
};

export function MonthCalendar({
  month,
  gridStart,
  gridEnd,
  appointments,
  timeZone,
  prevHref,
  nextHref,
  todayHref,
}: {
  month: Date;
  gridStart: Date;
  gridEnd: Date;
  appointments: AppointmentRow[];
  timeZone: string;
  prevHref: string;
  nextHref: string;
  todayHref: string;
}) {
  const inTz = { in: tz(timeZone) };
  const today = dayKey(new Date(), timeZone);
  const byDay = new Map<string, AppointmentRow[]>();
  for (const a of appointments) {
    const k = dayKey(a.starts_at, timeZone);
    byDay.set(k, [...(byDay.get(k) ?? []), a]);
  }
  const days: Date[] = [];
  for (let d = gridStart; d <= gridEnd; d = addDays(d, 1, inTz)) days.push(d);
  const monthKey = format(month, "yyyy-MM", inTz);

  return (
    <div className="rounded-3xl bg-card shadow-card overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
        <h2 className="text-[24px] font-bold tracking-[-0.03em] capitalize">{format(month, "MMMM yyyy", { ...inTz, locale: de })}</h2>
        <div className="flex gap-1">
          <Button variant="outline" size="icon-sm" asChild>
            <Link href={prevHref} aria-label="Vorheriger Monat"><ChevronLeft /></Link>
          </Button>
          <Button variant="outline" size="sm" asChild><Link href={todayHref}>Heute</Link></Button>
          <Button variant="outline" size="icon-sm" asChild>
            <Link href={nextHref} aria-label="Nächster Monat"><ChevronRight /></Link>
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-7 border-b text-center text-xs font-medium text-muted-foreground">
        {["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((d) => (
          <div key={d} className="py-2">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((d) => {
          const key = dayKey(d, timeZone);
          const items = byDay.get(key) ?? [];
          const inMonth = isSameMonth(d, month, inTz);
          return (
            <div
              key={key}
              className={cn(
                "group relative min-h-20 border-r border-b p-1 sm:min-h-28 sm:p-1.5 [&:nth-child(7n)]:border-r-0",
                !inMonth && "bg-muted/40",
              )}
            >
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    "inline-flex size-6 items-center justify-center rounded-full text-xs tabular",
                    key === today && "bg-ios-red font-semibold text-white",
                    !inMonth && "text-muted-foreground",
                  )}
                >
                  {format(d, "d", inTz)}
                </span>
                <Link
                  href={`/termine?monat=${monthKey}&neu=1&start=${key}`}
                  className="rounded p-0.5 text-muted-foreground opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-muted"
                  aria-label={`Termin am ${format(d, "d. MMMM", { ...inTz, locale: de })} anlegen`}
                >
                  <Plus className="size-3.5" />
                </Link>
              </div>
              <ul className="mt-1 space-y-1">
                {items.slice(0, 3).map((a) => (
                  <li key={a.id}>
                    <Link
                      href={`/termine?monat=${monthKey}&termin=${a.id}`}
                      className={cn("block truncate rounded-md border-l-[3px] px-1.5 py-0.5 text-[11px] leading-tight transition hover:brightness-95", STATUS_STYLE[a.status])}
                      title={`${formatTime(a.starts_at, timeZone)} ${a.title}`}
                    >
                      <span className="hidden font-medium sm:inline">{formatTime(a.starts_at, timeZone)} </span>
                      {a.title}
                    </Link>
                  </li>
                ))}
                {items.length > 3 && <li className="px-1 text-[11px] text-muted-foreground">+{items.length - 3} weitere</li>}
              </ul>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-3 px-4 py-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-warning" /> Vorgeschlagen</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-success" /> Vom Kunden bestätigt</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-muted-foreground/40" /> Abgeschlossen</span>
      </div>
    </div>
  );
}
