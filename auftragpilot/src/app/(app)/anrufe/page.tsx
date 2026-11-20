import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, Phone, Plus } from "lucide-react";
import { DemoBadge } from "@/components/shared/demo-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { FilterBar } from "@/components/shared/filter-bar";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CALL_OUTCOME, CALL_OUTCOMES, CALL_STATUS, CALL_STATUSES } from "@/config/labels";
import { formatDate, formatDuration, formatTime } from "@/lib/dates";
import { requireWorkspace } from "@/server/auth/context";
import { listCalls, parseCallFilters } from "@/server/queries/calls";
import { PAGE_SIZE } from "@/server/queries/search";

export const metadata: Metadata = { title: "Anrufe" };

export default async function CallsPage({ searchParams }: PageProps<"/anrufe">) {
  const sp = await searchParams;
  const ctx = await requireWorkspace();
  const filters = parseCallFilters(sp);
  const { calls, total } = await listCalls(ctx, filters);
  const tz = ctx.workspace.timezone;
  const hasFilters = Boolean(filters.q || filters.status || filters.outcome);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Anrufe"
        description="Alle eingehenden und ausgehenden Anrufe – manuell erfasst oder über eine verbundene Telefonie."
        actions={
          <Button asChild>
            <Link href="/anrufe/neu">
              <Plus /> Anruf erfassen
            </Link>
          </Button>
        }
      />
      <FilterBar
        searchPlaceholder="Anrufer, Nummer, Zusammenfassung …"
        filters={[
          { param: "status", label: "Status", options: CALL_STATUSES.map((s) => ({ value: s, label: CALL_STATUS[s].label })) },
          { param: "ergebnis", label: "Ergebnis", options: CALL_OUTCOMES.map((o) => ({ value: o, label: CALL_OUTCOME[o].label })) },
        ]}
      />
      {calls.length === 0 ? (
        <EmptyState
          icon={Phone}
          title={hasFilters ? "Keine passenden Anrufe" : "Noch keine Anrufe"}
          description={
            hasFilters
              ? "Passen Sie Suche oder Filter an."
              : "Erfassen Sie Anrufe manuell oder verbinden Sie einen Telefonieanbieter unter „KI-Telefonassistent“."
          }
          action={
            !hasFilters && (
              <Button asChild>
                <Link href="/anrufe/neu"><Plus /> Anruf erfassen</Link>
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="rounded-3xl bg-card shadow-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Datum</TableHead>
                  <TableHead>Anrufer</TableHead>
                  <TableHead className="hidden md:table-cell">Dauer</TableHead>
                  <TableHead>Ergebnis</TableHead>
                  <TableHead className="hidden sm:table-cell">Status</TableHead>
                  <TableHead className="hidden lg:table-cell">Lead</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {calls.map((c) => (
                  <TableRow key={c.id} className="relative">
                    <TableCell className="whitespace-nowrap tabular">
                      <span className="block">{formatDate(c.started_at, tz)}</span>
                      <span className="text-xs text-muted-foreground">{formatTime(c.started_at, tz)} Uhr</span>
                    </TableCell>
                    <TableCell className="max-w-[260px]">
                      <Link href={`/anrufe/${c.id}`} className="flex items-center gap-1.5 font-medium after:absolute after:inset-0 hover:underline">
                        {c.direction === "inbound" ? (
                          <ArrowDownLeft className="size-3.5 text-muted-foreground" aria-label="Eingehend" />
                        ) : (
                          <ArrowUpRight className="size-3.5 text-muted-foreground" aria-label="Ausgehend" />
                        )}
                        <span className="truncate">{c.caller_name || "Unbekannt"}</span>
                      </Link>
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        {c.caller_phone ?? "—"}
                        {c.needs_review && <AlertTriangle className="size-3.5 text-warning" aria-label="Prüfung erforderlich" />}
                        <DemoBadge show={c.is_demo} />
                      </span>
                    </TableCell>
                    <TableCell className="hidden md:table-cell tabular">{formatDuration(c.duration_seconds)}</TableCell>
                    <TableCell><StatusBadge map={CALL_OUTCOME} value={c.outcome} /></TableCell>
                    <TableCell className="hidden sm:table-cell"><StatusBadge map={CALL_STATUS} value={c.status} /></TableCell>
                    <TableCell className="hidden lg:table-cell">{c.lead?.name ?? <span className="text-muted-foreground">—</span>}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pagination page={filters.page} pageSize={PAGE_SIZE} total={total} basePath="/anrufe" params={sp} />
        </>
      )}
    </div>
  );
}
