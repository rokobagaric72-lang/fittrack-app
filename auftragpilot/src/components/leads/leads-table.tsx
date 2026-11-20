import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { DemoBadge } from "@/components/shared/demo-badge";
import { StatusBadge } from "@/components/shared/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LEAD_SOURCE, LEAD_STATUS, TRADE, URGENCY, type LeadSource, type Trade } from "@/config/labels";
import { formatDate } from "@/lib/dates";
import type { LeadListItem } from "@/server/queries/leads";

export function LeadsTable({ leads, memberNames, timeZone }: { leads: LeadListItem[]; memberNames: Record<string, string>; timeZone: string }) {
  return (
    <div className="rounded-3xl bg-card shadow-card overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead className="hidden md:table-cell">Gewerk</TableHead>
            <TableHead>Dringlichkeit</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="hidden lg:table-cell">Quelle</TableHead>
            <TableHead className="hidden lg:table-cell">Verantwortlich</TableHead>
            <TableHead className="hidden sm:table-cell">Eingang</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {leads.map((l) => (
            <TableRow key={l.id} className="relative">
              <TableCell className="max-w-[240px]">
                <Link href={`/leads/${l.id}`} className="font-medium after:absolute after:inset-0 hover:underline">
                  {l.name}
                </Link>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="truncate">{[l.phone, l.city].filter(Boolean).join(" · ") || "—"}</span>
                  {l.needs_review && <AlertTriangle className="size-3.5 text-warning" aria-label="Prüfung erforderlich" />}
                  <DemoBadge show={l.is_demo} />
                </div>
              </TableCell>
              <TableCell className="hidden md:table-cell">{TRADE[l.trade as Trade]}</TableCell>
              <TableCell>
                <StatusBadge map={URGENCY} value={l.urgency} />
              </TableCell>
              <TableCell>
                <StatusBadge map={LEAD_STATUS} value={l.status} />
              </TableCell>
              <TableCell className="hidden lg:table-cell">{LEAD_SOURCE[l.source as LeadSource]}</TableCell>
              <TableCell className="hidden lg:table-cell">
                {l.assigned_to ? memberNames[l.assigned_to] ?? "—" : <span className="text-muted-foreground">—</span>}
              </TableCell>
              <TableCell className="hidden text-muted-foreground sm:table-cell tabular">{formatDate(l.created_at, timeZone)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
