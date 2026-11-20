"use client";

import { useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import { DemoBadge } from "@/components/shared/demo-badge";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LEAD_STATUS, LEAD_STATUSES, TRADE, URGENCY, type LeadStatus, type Trade } from "@/config/labels";
import { cn } from "@/lib/utils";
import { updateLeadStatusAction } from "@/server/actions/leads";

type KanbanLead = {
  id: string;
  name: string;
  phone: string | null;
  trade: string;
  urgency: string;
  status: string;
  is_demo: boolean;
  assigned_to: string | null;
};

export function LeadsKanban({ leads, memberNames }: { leads: KanbanLead[]; memberNames: Record<string, string> }) {
  const [, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(leads, (state, update: { id: string; status: string }) =>
    state.map((l) => (l.id === update.id ? { ...l, status: update.status } : l)),
  );
  const [dragOver, setDragOver] = useState<string | null>(null);

  function move(id: string, status: LeadStatus) {
    const lead = optimistic.find((l) => l.id === id);
    if (!lead || lead.status === status) return;
    startTransition(async () => {
      setOptimistic({ id, status });
      const result = await updateLeadStatusAction({ id, status });
      if (!result.ok) toast.error(result.error);
      else toast.success(`„${lead.name}“ → ${LEAD_STATUS[status].label}`);
    });
  }

  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
      <div className="grid min-w-[1080px] grid-cols-6 gap-3">
        {LEAD_STATUSES.map((status) => {
          const items = optimistic.filter((l) => l.status === status);
          return (
            <section
              key={status}
              aria-label={LEAD_STATUS[status].label}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(status);
              }}
              onDragLeave={() => setDragOver((s) => (s === status ? null : s))}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(null);
                const id = e.dataTransfer.getData("text/lead-id");
                if (id) move(id, status);
              }}
              className={cn(
                "flex min-h-64 flex-col rounded-3xl bg-black/[0.035] p-2.5 transition-colors",
                dragOver === status && "bg-primary/10 ring-2 ring-primary/40",
              )}
            >
              <header className="flex items-center justify-between px-1.5 pt-1 pb-2">
                <StatusBadge map={LEAD_STATUS} value={status} />
                <span className="text-xs font-medium text-muted-foreground tabular">{items.length}</span>
              </header>
              <ul className="flex flex-1 flex-col gap-2">
                {items.map((l) => (
                  <li
                    key={l.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/lead-id", l.id);
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    className="group relative cursor-grab rounded-2xl bg-card p-3.5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-float active:cursor-grabbing"
                  >
                    <div className="flex items-start gap-2">
                      <Link href={`/leads/${l.id}`} className="min-w-0 flex-1 text-sm font-medium hover:underline">
                        <span className="line-clamp-2">{l.name}</span>
                      </Link>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" className="-mt-1 -mr-1 size-7" aria-label={`Status von ${l.name} ändern`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel className="text-xs text-muted-foreground">Verschieben nach</DropdownMenuLabel>
                          {LEAD_STATUSES.filter((s) => s !== l.status).map((s) => (
                            <DropdownMenuItem key={s} onSelect={() => move(l.id, s)}>
                              {LEAD_STATUS[s].label}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {TRADE[l.trade as Trade]}
                      {l.assigned_to && memberNames[l.assigned_to] ? ` · ${memberNames[l.assigned_to]}` : ""}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {l.urgency !== "normal" && <StatusBadge map={URGENCY} value={l.urgency} />}
                      <DemoBadge show={l.is_demo} />
                    </div>
                  </li>
                ))}
                {items.length === 0 && (
                  <li className="rounded-2xl border-2 border-dashed border-black/[0.08] p-4 text-center text-[13px] text-muted-foreground">
                    Hierher ziehen
                  </li>
                )}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
