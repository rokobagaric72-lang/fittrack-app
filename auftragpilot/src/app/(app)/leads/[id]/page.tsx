import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  CalendarPlus,
  FilePlus2,
  Mail,
  MapPin,
  MessageSquareText,
  Pencil,
  Phone,
  PhoneCall,
  Trash2,
} from "lucide-react";
import { LeadNoteForm } from "@/components/leads/lead-note-form";
import { LeadStatusSelect } from "@/components/leads/lead-status-select";
import { ActionButton } from "@/components/shared/action-button";
import { DemoBadge } from "@/components/shared/demo-badge";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  APPOINTMENT_STATUS,
  CALLBACK_STATUS,
  CALL_OUTCOME,
  LEAD_SOURCE,
  OFFER_STATUS,
  TRADE,
  URGENCY,
  type LeadSource,
  type Trade,
} from "@/config/labels";
import { formatDate, formatDateTime, formatDuration, formatRelative } from "@/lib/dates";
import { formatEuroCents, telHref } from "@/lib/format";
import { deleteLeadAction, markLeadReviewedAction } from "@/server/actions/leads";
import { requireWorkspace } from "@/server/auth/context";
import { can } from "@/server/auth/permissions";
import { getLead } from "@/server/queries/leads";
import { listMembers, memberName } from "@/server/queries/members";

export const metadata: Metadata = { title: "Lead" };

const FIELD_LABELS: Record<string, string> = {
  name: "Name",
  phone: "Telefon",
  address: "Adresse",
  problem: "Anliegen",
  urgency: "Dringlichkeit",
  email: "E-Mail",
};

export default async function LeadDetailPage({ params }: PageProps<"/leads/[id]">) {
  const { id } = await params;
  const ctx = await requireWorkspace();
  const [data, members] = await Promise.all([getLead(ctx, id), listMembers(ctx)]);
  if (!data) notFound();
  const { lead, calls, appointments, callbacks, offers, activities } = data;
  const tz = ctx.workspace.timezone;
  const address = [lead.street, [lead.postal_code, lead.city].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  const deleteLead = deleteLeadAction.bind(null, lead.id);
  const markReviewed = markLeadReviewedAction.bind(null, lead.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 space-y-2">
          <Link href="/leads" className="text-sm text-muted-foreground hover:underline">
            ← Alle Leads
          </Link>
          <h1 className="text-2xl font-semibold break-words">{lead.name}</h1>
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge map={URGENCY} value={lead.urgency} />
            <DemoBadge show={lead.is_demo} />
            <span className="text-sm text-muted-foreground">
              {TRADE[lead.trade as Trade]} · Quelle: {LEAD_SOURCE[lead.source as LeadSource]} · angelegt {formatRelative(lead.created_at)}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LeadStatusSelect id={lead.id} status={lead.status} />
          <Button variant="outline" asChild>
            <Link href={`/leads/${lead.id}/bearbeiten`}>
              <Pencil /> Bearbeiten
            </Link>
          </Button>
          {can(ctx.role, "leads.delete") && (
            <ActionButton
              variant="outline"
              className="text-destructive"
              action={deleteLead}
              redirectTo="/leads"
              confirm={{
                title: "Lead löschen?",
                description:
                  "Der Lead und seine Notizen werden dauerhaft gelöscht. Verknüpfte Anrufe, Termine und Angebote bleiben ohne Verknüpfung erhalten.",
                confirmLabel: "Endgültig löschen",
                destructive: true,
              }}
            >
              <Trash2 /> Löschen
            </ActionButton>
          )}
        </div>
      </div>

      {lead.needs_review && (
        <Alert variant="warning">
          <AlertTriangle />
          <AlertTitle>Menschliche Prüfung erforderlich</AlertTitle>
          <AlertDescription>
            <p>
              Dieser Lead wurde automatisch erfasst
              {lead.urgency === "emergency" ? " und als möglicher Notfall eingestuft" : ""}. Bitte Angaben prüfen, bevor
              Zusagen gemacht werden.
              {lead.uncertain_fields.length > 0 &&
                ` Unsichere Angaben: ${lead.uncertain_fields.map((f) => FIELD_LABELS[f] ?? f).join(", ")}.`}
            </p>
            <ActionButton size="sm" variant="outline" action={markReviewed} className="mt-1">
              Als geprüft markieren
            </ActionButton>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Anliegen</CardTitle>
            </CardHeader>
            <CardContent>
              {lead.problem_description ? (
                <p className="text-sm whitespace-pre-wrap">{lead.problem_description}</p>
              ) : (
                <p className="text-sm text-muted-foreground">Keine Beschreibung hinterlegt.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Nächste Schritte</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href={`/rueckrufe?neu=1&lead=${lead.id}`}>
                  <PhoneCall /> Rückruf planen
                </Link>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link href={`/termine?neu=1&lead=${lead.id}`}>
                  <CalendarPlus /> Termin vorschlagen
                </Link>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link href={`/angebote?neu=1&lead=${lead.id}`}>
                  <FilePlus2 /> Angebot erfassen
                </Link>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link href={`/anrufe/neu?lead=${lead.id}`}>
                  <Phone /> Anruf erfassen
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Verknüpfte Vorgänge</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5 text-sm">
              <LinkedSection title="Anrufe" empty="Keine Anrufe verknüpft.">
                {calls.map((c) => (
                  <li key={c.id}>
                    <Link href={`/anrufe/${c.id}`} className="flex items-center gap-2 rounded-md p-1.5 hover:bg-muted">
                      <span className="flex-1">
                        {formatDateTime(c.started_at, tz)} · {formatDuration(c.duration_seconds)}
                        {c.summary && <span className="block truncate text-xs text-muted-foreground">{c.summary}</span>}
                      </span>
                      <StatusBadge map={CALL_OUTCOME} value={c.outcome} />
                    </Link>
                  </li>
                ))}
              </LinkedSection>
              <LinkedSection title="Termine" empty="Keine Termine.">
                {appointments.map((a) => (
                  <li key={a.id}>
                    <Link href={`/termine?termin=${a.id}`} className="flex items-center gap-2 rounded-md p-1.5 hover:bg-muted">
                      <span className="flex-1">
                        {a.title} <span className="text-muted-foreground">· {formatDateTime(a.starts_at, tz)}</span>
                      </span>
                      <StatusBadge map={APPOINTMENT_STATUS} value={a.status} />
                    </Link>
                  </li>
                ))}
              </LinkedSection>
              <LinkedSection title="Rückrufe" empty="Keine Rückrufe.">
                {callbacks.map((c) => (
                  <li key={c.id} className="flex items-center gap-2 p-1.5">
                    <span className="flex-1">
                      {c.title} <span className="text-muted-foreground">· fällig {formatDateTime(c.due_at, tz)}</span>
                    </span>
                    <StatusBadge map={CALLBACK_STATUS} value={c.status} />
                  </li>
                ))}
              </LinkedSection>
              <LinkedSection title="Angebote" empty="Keine Angebote.">
                {offers.map((o) => (
                  <li key={o.id}>
                    <Link href={`/angebote?angebot=${o.id}`} className="flex items-center gap-2 rounded-md p-1.5 hover:bg-muted">
                      <span className="flex-1">
                        {o.title} <span className="text-muted-foreground">· {formatEuroCents(Number(o.amount_cents))}</span>
                      </span>
                      <StatusBadge map={OFFER_STATUS} value={o.status} />
                    </Link>
                  </li>
                ))}
              </LinkedSection>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notizen & Aktivitätshistorie</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <LeadNoteForm leadId={lead.id} />
              {activities.length === 0 ? (
                <p className="text-sm text-muted-foreground">Noch keine Aktivitäten.</p>
              ) : (
                <ol className="relative space-y-4 border-l pl-5">
                  {activities.map((a) => (
                    <li key={a.id} className="relative">
                      <span className="absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-card bg-primary/70" />
                      <p className={a.type === "note" ? "rounded-md bg-muted/60 p-2.5 text-sm whitespace-pre-wrap" : "text-sm"}>
                        {a.type === "note" && <MessageSquareText className="mr-1.5 inline size-3.5 text-muted-foreground" />}
                        {a.message}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatDateTime(a.created_at, tz)} · {a.actor?.full_name || a.actor?.email || "System"}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Kontakt</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {lead.phone ? (
              <a href={telHref(lead.phone)} className="flex items-center gap-2 text-primary hover:underline">
                <Phone className="size-4" /> {lead.phone}
              </a>
            ) : (
              <p className="flex items-center gap-2 text-muted-foreground"><Phone className="size-4" /> Keine Telefonnummer</p>
            )}
            {lead.email && (
              <a href={`mailto:${lead.email}`} className="flex items-center gap-2 break-all text-primary hover:underline">
                <Mail className="size-4 shrink-0" /> {lead.email}
              </a>
            )}
            {address && (
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" /> {address}
              </p>
            )}
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t pt-3">
              <dt className="text-muted-foreground">Verantwortlich</dt>
              <dd>{memberName(members, lead.assigned_to) ?? "—"}</dd>
              <dt className="text-muted-foreground">Angelegt</dt>
              <dd>{formatDate(lead.created_at, tz)}</dd>
              <dt className="text-muted-foreground">Geändert</dt>
              <dd>{formatDateTime(lead.updated_at, tz)}</dd>
            </dl>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function LinkedSection({ title, empty, children }: { title: string; empty: string; children: React.ReactNode[] }) {
  return (
    <section>
      <h3 className="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</h3>
      {children.length === 0 ? <p className="text-muted-foreground">{empty}</p> : <ul className="space-y-0.5">{children}</ul>}
    </section>
  );
}
