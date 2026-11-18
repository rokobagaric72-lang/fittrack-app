import type { Metadata } from "next";
import Link from "next/link";
import { addHours } from "date-fns";
import { Check, Pencil, Phone, PhoneCall, Plus, RotateCcw, Trash2 } from "lucide-react";
import { CallbackDialog } from "@/components/scheduling/callback-dialog";
import { ActionButton } from "@/components/shared/action-button";
import { DemoBadge } from "@/components/shared/demo-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { FilterBar } from "@/components/shared/filter-bar";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CALLBACK_STATUS, URGENCY } from "@/config/labels";
import { dayRange, formatDateTime, isoToLocalInput } from "@/lib/dates";
import { telHref } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { CallbackInput } from "@/validation/scheduling";
import { deleteCallbackAction, setCallbackStatusAction } from "@/server/actions/scheduling";
import { requireWorkspace } from "@/server/auth/context";
import { leadOptions } from "@/server/queries/leads";
import { listMembers, memberName, type MemberOption } from "@/server/queries/members";
import { listCallbacks, type CallbackRow } from "@/server/queries/scheduling";

export const metadata: Metadata = { title: "Rückrufe" };

export default async function CallbacksPage({ searchParams }: PageProps<"/rueckrufe">) {
  const sp = await searchParams;
  const ctx = await requireWorkspace();
  const tzName = ctx.workspace.timezone;
  const showDone = sp.status === "erledigt";
  const assigned = typeof sp.zustaendig === "string" && /^[0-9a-f-]{36}$|^none$/.test(sp.zustaendig) ? sp.zustaendig : undefined;
  const selectedId = typeof sp.rueckruf === "string" && /^[0-9a-f-]{36}$/.test(sp.rueckruf) ? sp.rueckruf : null;
  const wantsNew = sp.neu === "1";

  const [callbacks, members, leads] = await Promise.all([
    listCallbacks(ctx, { assigned, showDone }),
    listMembers(ctx),
    selectedId || wantsNew ? leadOptions(ctx) : Promise.resolve([]),
  ]);
  const memberOptions = members.map((m) => ({ value: m.userId, label: m.name }));

  let dialog: React.ReactNode = null;
  if (selectedId) {
    const { data: cb } = await ctx.supabase.from("callback_tasks").select("*").eq("workspace_id", ctx.workspace.id).eq("id", selectedId).maybeSingle();
    if (cb) {
      dialog = (
        <CallbackDialog key={cb.id} callbackId={cb.id} leads={leads} members={memberOptions}
          defaults={{
            title: cb.title, contactName: cb.contact_name ?? "", phone: cb.phone ?? "", notes: cb.notes ?? "",
            dueAt: isoToLocalInput(cb.due_at, tzName), priority: cb.priority as CallbackInput["priority"],
            leadId: cb.lead_id ?? "", callId: cb.call_id ?? "", assignedTo: cb.assigned_to ?? "",
          }} />
      );
    }
  } else if (wantsNew) {
    const leadId = typeof sp.lead === "string" && /^[0-9a-f-]{36}$/.test(sp.lead) ? sp.lead : "";
    const callId = typeof sp.anruf === "string" && /^[0-9a-f-]{36}$/.test(sp.anruf) ? sp.anruf : "";
    let prefill = { contactName: "", phone: "", title: "" };
    if (leadId) {
      const { data: l } = await ctx.supabase.from("leads").select("name, phone").eq("workspace_id", ctx.workspace.id).eq("id", leadId).maybeSingle();
      if (l) prefill = { contactName: l.name, phone: l.phone ?? "", title: `Rückruf: ${l.name}` };
    } else if (callId) {
      const { data: c } = await ctx.supabase.from("calls").select("caller_name, caller_phone").eq("workspace_id", ctx.workspace.id).eq("id", callId).maybeSingle();
      if (c) prefill = { contactName: c.caller_name ?? "", phone: c.caller_phone ?? "", title: `Rückruf: ${c.caller_name ?? c.caller_phone ?? "Anrufer"}` };
    }
    dialog = (
      <CallbackDialog key="new" callbackId={null} leads={leads} members={memberOptions}
        defaults={{
          ...prefill, notes: "", dueAt: isoToLocalInput(addHours(new Date(), 2), tzName), priority: "normal",
          leadId, callId, assignedTo: "",
        }} />
    );
  }

  const now = new Date();
  const today = dayRange(tzName, now);
  const groups = showDone
    ? [{ title: "Erledigt / verworfen", items: callbacks }]
    : [
        { title: "Überfällig", items: callbacks.filter((c) => new Date(c.due_at) < now), tone: "danger" as const },
        { title: "Heute", items: callbacks.filter((c) => new Date(c.due_at) >= now && new Date(c.due_at) < today.to) },
        { title: "Demnächst", items: callbacks.filter((c) => new Date(c.due_at) >= today.to) },
      ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Rückrufe"
        description="Rückrufaufgaben mit Fälligkeit. Fällige Rückrufe erzeugen automatisch eine Benachrichtigung."
        actions={<Button asChild><Link href="/rueckrufe?neu=1"><Plus /> Rückruf planen</Link></Button>}
      />
      <FilterBar
        filters={[
          { param: "status", label: "Ansicht", options: [{ value: "erledigt", label: "Erledigte anzeigen" }] },
          { param: "zustaendig", label: "Verantwortlich",
            options: [{ value: "none", label: "Nicht zugewiesen" }, ...memberOptions] },
        ]}
      />
      {callbacks.length === 0 ? (
        <EmptyState icon={PhoneCall} title={showDone ? "Keine erledigten Rückrufe" : "Keine offenen Rückrufe"}
          description="Planen Sie Rückrufe direkt aus einem Anruf oder Lead heraus." />
      ) : (
        groups.filter((g) => g.items.length > 0).map((g) => (
          <section key={g.title} className="space-y-2">
            <h2 className={cn("text-sm font-semibold", "tone" in g && g.tone === "danger" ? "text-destructive" : "text-muted-foreground")}>
              {g.title} <span className="tabular">({g.items.length})</span>
            </h2>
            <Card className="gap-0 divide-y py-0">
              {g.items.map((c) => <CallbackItem key={c.id} c={c} tzName={tzName} members={members} />)}
            </Card>
          </section>
        ))
      )}
      {dialog}
    </div>
  );
}

function CallbackItem({ c, tzName, members }: { c: CallbackRow; tzName: string; members: MemberOption[] }) {
  const overdue = c.status === "open" && new Date(c.due_at) < new Date();
  return (
    <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-medium">{c.title}</span>
          {c.priority !== "normal" && <StatusBadge map={URGENCY} value={c.priority} />}
          {c.status !== "open" && <StatusBadge map={CALLBACK_STATUS} value={c.status} />}
          <DemoBadge show={c.is_demo} />
        </div>
        <p className="text-sm text-muted-foreground">
          <span className={overdue ? "font-medium text-destructive" : undefined}>
            {c.status === "open" ? "Fällig" : "War fällig"} {formatDateTime(c.due_at, tzName)}
          </span>
          {c.contact_name && ` · ${c.contact_name}`}
          {c.lead && <> · <Link href={`/leads/${c.lead.id}`} className="text-primary hover:underline">Lead</Link></>}
          {` · ${memberName(members, c.assigned_to) ?? "alle"}`}
          {c.status === "open" && (c.reminder_sent_at ? " · Erinnerung gesendet" : " · Erinnerung geplant")}
        </p>
        {c.notes && <p className="line-clamp-2 text-sm">{c.notes}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {c.phone && (
          <Button variant="outline" size="sm" asChild>
            <a href={telHref(c.phone)}><Phone /> {c.phone}</a>
          </Button>
        )}
        {c.status === "open" ? (
          <ActionButton size="sm" action={setCallbackStatusAction.bind(null, { id: c.id, status: "done" })}>
            <Check /> Erledigt
          </ActionButton>
        ) : (
          <ActionButton size="sm" variant="outline" action={setCallbackStatusAction.bind(null, { id: c.id, status: "open" })}>
            <RotateCcw /> Öffnen
          </ActionButton>
        )}
        <Button variant="ghost" size="icon-sm" asChild>
          <Link href={`/rueckrufe?rueckruf=${c.id}`} aria-label="Bearbeiten"><Pencil /></Link>
        </Button>
        <ActionButton variant="ghost" size="icon-sm" aria-label="Löschen" action={deleteCallbackAction.bind(null, c.id)}
          confirm={{ title: "Rückruf löschen?", description: "Die Aufgabe wird dauerhaft gelöscht.", confirmLabel: "Löschen", destructive: true }}>
          <Trash2 />
        </ActionButton>
      </div>
    </div>
  );
}
