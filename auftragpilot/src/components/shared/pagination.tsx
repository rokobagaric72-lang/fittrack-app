import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Pagination({
  page,
  pageSize,
  total,
  basePath,
  params,
}: {
  page: number;
  pageSize: number;
  total: number;
  basePath: string;
  params: Record<string, string | string[] | undefined>;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (typeof v === "string" && k !== "seite") sp.set(k, v);
    sp.set("seite", String(p));
    return `${basePath}?${sp.toString()}`;
  };
  return (
    <nav aria-label="Seiten" className="flex items-center justify-between gap-2 pt-4 text-sm text-muted-foreground">
      <span>
        Seite {page} von {pages} · {total} Einträge
      </span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" asChild disabled={page <= 1}>
          {page <= 1 ? (
            <span aria-disabled>
              <ChevronLeft /> Zurück
            </span>
          ) : (
            <Link href={href(page - 1)}>
              <ChevronLeft /> Zurück
            </Link>
          )}
        </Button>
        <Button variant="outline" size="sm" asChild disabled={page >= pages}>
          {page >= pages ? (
            <span aria-disabled>
              Weiter <ChevronRight />
            </span>
          ) : (
            <Link href={href(page + 1)}>
              Weiter <ChevronRight />
            </Link>
          )}
        </Button>
      </div>
    </nav>
  );
}
