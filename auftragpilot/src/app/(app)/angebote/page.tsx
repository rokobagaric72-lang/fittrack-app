import type { Metadata } from "next";
import Link from "next/link";
import { AlarmClock, Check, FilePenLine, FileText, Mail, Pencil, Plus, Trash2, X } from "lucide-react";
import { OfferDialog } from "@/components/scheduling/offer-dialog";
import { ActionButton } from "@/components/shared/action-button";
import { CopyField } from "@/components/shared/copy-field";
import { DemoBadge } from "@/components/shared/demo-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { FilterBar } from "@/components/shared/filter-bar";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { OFFER_STATUS, OFFER_STATUSES } from "@/config/labels";
import { dateInputInDays, formatDate, todayInTz } from "@/lib/dates";
import { formatEuroCents } from "@/lib/format";
import type { OfferInput } from "@/validation/offers";
import { createFollowUpDraftAction, deleteOfferAction, setOfferStatusAction } from "@/server/actions/offers";
import { requireWorkspace } from "@/server/auth/context";
import { can } from "@/server/auth/permissions";
import { leadOptions } from "@/server/queries/leads";
import { pickEnum } from "@/server/queries/search";

export const metadata: Metadata = { title: "Angebote" };

function centsToInput(c: number) {
  return (c / 100).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default async function OffersPage({ searchParams }: PageProps<"/angebote">) {
  const sp = await searchParams;
  const ctx = await requireWorkspace();
  const tzName = ctx.workspace.timezone;
  const status = pickEnum(OFFER_STATUSES, sp.status);
  const selectedId = typeof sp.angebot === "string" && /^[0-9a-f-]{36}$/.test(sp.angebot) ? sp.angebot : null;
  const wantsNew = sp.neu === "1";
  const today = todayInTz(tzName);

  let q = ctx.supabase.from("offers").select("*, lead:leads(id, name, email)").eq("workspace_id", ctx.workspace.id)
    .order("follow_up_date", { ascending: true, nullsFirst: false }).order("offer_date", { ascending: false }).limit(300);
  if (status) q = q.eq("status", status);
  const [{ data: offers }, leads] = await Promise.all([q, selectedId || wantsNew ? leadOptions(ctx) : Promise.resolve([])]);
  const list = offers ?? [];
  const due = list.filter((o) => ["open", "followed_up"].includes(o.status) && o.follow_up_date && o.follow_up_date <= today);
  const openVolume = list.filter((o) => ["open", "followed_up"].includes(o.status)).reduce((s, o) => s + Number(o.amount_cents), 0);

  let dialog: React.ReactNode = null;
  const selected = selectedId ? list.find((o) => o.id === selectedId) ?? (await ctx.supabase.from("offers").select("*").eq("workspace_id", ctx.workspace.id).eq("id", selectedId).maybeSingle()).data : null;
  if (selected) {
    dialog = (
      <OfferDialog key={selected.id} offerId={selected.id} leads={leads}
        defaults={{
          customerName: selected.customer_name, title: selected.title, amount: centsToInput(Number(selected.amount_cents)),
          offerDate: selected.offer_date, followUpDate: selected.follow_up_date ?? "", status: selected.status as OfferInput["status"],
          notes: selected.notes ?? "", leadId: selected.lead_id ?? "",
        }} />
    );
  } else if (wantsNew) {
    const leadId = typeof sp.lead === "string" && leads.some((l) => l.value === sp.lead) ? sp.lead : "";
    const followUp = dateInputInDays(7, tzName);
    dialog = (
      <OfferDialog key="new" offerId={null} leads={leads}
        defaults={{
          customerName: leads.find((l) => l.value === leadId)?.label.split(" · ")[0] ?? "", title: "", amount: "",
          offerDate: today, followUpDate: followUp, status: "open", notes: "", leadId,
        }} />
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Angebote"
        description={`Nachverfolgung erstellter Angebote · offenes Volumen ${formatEuroCents(openVolume)}`}
        actions={<Button asChild><Link href="/angebote?neu=1"><Plus /> Angebot erfassen</Link></Button>}
      />
      {due.length > 0 && (
        <Card className="border-warning/50 bg-warning/5 py-4">
          <CardContent className="flex items-center gap-3 text-sm">
            <AlarmClock className="size-5 text-[oklch(0.5_0.11_60)]" />
            <span><strong>{due.length}</strong> {due.length === 1 ? "Angebot ist" : "Angebote sind"} zum Nachfassen fällig.</span>
          </CardContent>
        </Card>
      )}
      <FilterBar filters={[{ param: "status", label: "Status", options: OFFER_STATUSES.map((s) => ({ value: s, label: OFFER_STATUS[s].label })) }]} />
      {list.length === 0 ? (
        <EmptyState icon={FileText} title={status ? "Keine Angebote mit diesem Status" : "Noch keine Angebote"}
          description="Erfassen Sie Angebote mit Betrag und Nachfassdatum, damit keines in Vergessenheit gerät." />
      ) : (
        <div className="grid gap-3">
          {list.map((o) => {
            const isDue = due.some((d) => d.id === o.id);
            const mailto = o.follow_up_draft && o.lead?.email
              ? `mailto:${encodeURIComponent(o.lead.email)}?subject=${encodeURIComponent(o.follow_up_draft.split("\n")[0].replace(/^Betreff: /, ""))}&body=${encodeURIComponent(o.follow_up_draft.split("\n").slice(2).join("\n"))}`
              : null;
            return (
              <Card key={o.id} className="gap-3 py-4">
                <CardContent className="space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-medium">{o.title}</span>
                        <StatusBadge map={OFFER_STATUS} value={o.status} />
                        {isDue && <Badge variant="warning"><AlarmClock /> Nachfassen fällig</Badge>}
                        <DemoBadge show={o.is_demo} />
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {o.customer_name}
                        {o.lead && <> · <Link href={`/leads/${o.lead.id}`} className="text-primary hover:underline">Lead</Link></>}
                        {` · vom ${formatDate(o.offer_date + "T12:00:00Z", tzName)}`}
                        {o.follow_up_date && ` · nachfassen ${formatDate(o.follow_up_date + "T12:00:00Z", tzName)}`}
                      </p>
                    </div>
                    <p className="text-lg font-semibold tabular">{formatEuroCents(Number(o.amount_cents))}</p>
                  </div>
                  {o.follow_up_draft && (
                    <details className="rounded-md border bg-muted/40 p-3 text-sm">
                      <summary className="cursor-pointer font-medium">Nachfass-Entwurf (nicht versendet)</summary>
                      <pre className="mt-2 font-sans text-sm whitespace-pre-wrap">{o.follow_up_draft}</pre>
                      <div className="mt-2 space-y-2">
                        <CopyField value={o.follow_up_draft} label="Entwurf" />
                        {mailto && (
                          <Button variant="outline" size="sm" asChild>
                            <a href={mailto}><Mail /> Im E-Mail-Programm öffnen</a>
                          </Button>
                        )}
                      </div>
                    </details>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {["open", "followed_up"].includes(o.status) && (
                      <>
                        <ActionButton size="sm" variant="outline" action={createFollowUpDraftAction.bind(null, o.id)}>
                          <FilePenLine /> Entwurf vorbereiten
                        </ActionButton>
                        <ActionButton size="sm" variant="outline" action={setOfferStatusAction.bind(null, { id: o.id, status: "followed_up" })}>
                          <Check /> Nachgefasst
                        </ActionButton>
                        <ActionButton size="sm" variant="outline" action={setOfferStatusAction.bind(null, { id: o.id, status: "accepted" })}>
                          <Check /> Angenommen
                        </ActionButton>
                        <ActionButton size="sm" variant="outline" action={setOfferStatusAction.bind(null, { id: o.id, status: "declined" })}>
                          <X /> Abgelehnt
                        </ActionButton>
                      </>
                    )}
                    <Button size="sm" variant="ghost" asChild>
                      <Link href={`/angebote?angebot=${o.id}`}><Pencil /> Bearbeiten</Link>
                    </Button>
                    {can(ctx.role, "offers.delete") && (
                      <ActionButton size="sm" variant="ghost" className="text-destructive" action={deleteOfferAction.bind(null, o.id)}
                        confirm={{ title: "Angebot löschen?", description: "Das Angebot wird dauerhaft gelöscht.", confirmLabel: "Löschen", destructive: true }}>
                        <Trash2 /> Löschen
                      </ActionButton>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
      {dialog}
    </div>
  );
}
