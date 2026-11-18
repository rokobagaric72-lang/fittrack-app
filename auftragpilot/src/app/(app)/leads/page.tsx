import type { Metadata } from "next";
import Link from "next/link";
import { Columns3, List, Plus, Users } from "lucide-react";
import { LeadsKanban } from "@/components/leads/leads-kanban";
import { LeadsTable } from "@/components/leads/leads-table";
import { EmptyState } from "@/components/shared/empty-state";
import { FilterBar } from "@/components/shared/filter-bar";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { ViewToggle } from "@/components/shared/view-toggle";
import { Button } from "@/components/ui/button";
import { LEAD_SOURCE, LEAD_SOURCES, LEAD_STATUS, LEAD_STATUSES, URGENCIES, URGENCY } from "@/config/labels";
import { requireWorkspace } from "@/server/auth/context";
import { listLeads, parseLeadFilters } from "@/server/queries/leads";
import { listMembers } from "@/server/queries/members";
import { PAGE_SIZE } from "@/server/queries/search";

export const metadata: Metadata = { title: "Leads" };

export default async function LeadsPage({ searchParams }: PageProps<"/leads">) {
  const sp = await searchParams;
  const view = sp.ansicht === "kanban" ? "kanban" : "tabelle";
  const ctx = await requireWorkspace();
  const filters = parseLeadFilters(sp);
  const [{ leads, total }, members] = await Promise.all([
    listLeads(ctx, filters, { all: view === "kanban" }),
    listMembers(ctx),
  ]);
  const memberNames = Object.fromEntries(members.map((m) => [m.userId, m.name]));
  const hasFilters = Boolean(filters.q || filters.status || filters.urgency || filters.source || filters.assigned);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Leads"
        description="Kundenanfragen erfassen, priorisieren und nachverfolgen."
        actions={
          <>
            <ViewToggle
              basePath="/leads"
              active={view}
              params={sp}
              views={[
                { key: "tabelle", label: "Tabelle", icon: List },
                { key: "kanban", label: "Kanban", icon: Columns3 },
              ]}
            />
            <Button asChild>
              <Link href="/leads/neu">
                <Plus /> Neuer Lead
              </Link>
            </Button>
          </>
        }
      />
      <FilterBar
        searchPlaceholder="Name, Telefon, Ort, Anliegen …"
        filters={[
          ...(view === "tabelle"
            ? [{ param: "status", label: "Status", options: LEAD_STATUSES.map((s) => ({ value: s, label: LEAD_STATUS[s].label })) }]
            : []),
          { param: "dringlichkeit", label: "Dringlichkeit", options: URGENCIES.map((u) => ({ value: u, label: URGENCY[u].label })) },
          { param: "quelle", label: "Quelle", options: LEAD_SOURCES.map((s) => ({ value: s, label: LEAD_SOURCE[s] })) },
          {
            param: "zustaendig",
            label: "Verantwortlich",
            options: [{ value: "none", label: "Nicht zugewiesen" }, ...members.map((m) => ({ value: m.userId, label: m.name }))],
          },
        ]}
      />
      {leads.length === 0 ? (
        <EmptyState
          icon={Users}
          title={hasFilters ? "Keine passenden Leads" : "Noch keine Leads"}
          description={
            hasFilters
              ? "Passen Sie Suche oder Filter an."
              : "Legen Sie Ihren ersten Lead an – oder erfassen Sie einen Anruf und verknüpfen Sie ihn."
          }
          action={
            !hasFilters && (
              <Button asChild>
                <Link href="/leads/neu">
                  <Plus /> Lead anlegen
                </Link>
              </Button>
            )
          }
        />
      ) : view === "kanban" ? (
        <LeadsKanban leads={leads} memberNames={memberNames} />
      ) : (
        <>
          <LeadsTable leads={leads} memberNames={memberNames} timeZone={ctx.workspace.timezone} />
          <Pagination page={filters.page} pageSize={PAGE_SIZE} total={total} basePath="/leads" params={sp} />
        </>
      )}
    </div>
  );
}
