import type { Metadata } from "next";
import Link from "next/link";
import { tz } from "@date-fns/tz";
import { addHours, format } from "date-fns";
import { CalendarDays, List, Plus } from "lucide-react";
import { AppointmentDialog } from "@/components/scheduling/appointment-dialog";
import { MonthCalendar } from "@/components/scheduling/month-calendar";
import { DemoBadge } from "@/components/shared/demo-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { ViewToggle } from "@/components/shared/view-toggle";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { APPOINTMENT_STATUS } from "@/config/labels";
import { formatDateTime, formatTime, isoToLocalInput, localInputToIso, nextFullHour } from "@/lib/dates";
import type { AppointmentInput } from "@/validation/scheduling";
import { requireWorkspace } from "@/server/auth/context";
import { leadOptions } from "@/server/queries/leads";
import { listMembers, memberName } from "@/server/queries/members";
import {
  getAppointment,
  listAppointmentsBetween,
  listUpcomingAppointments,
  monthGridRange,
  parseMonth,
} from "@/server/queries/scheduling";

export const metadata: Metadata = { title: "Termine" };

function reminderMinutes(startsAt: string, reminderAt: string | null): AppointmentInput["reminderMinutes"] {
  if (!reminderAt) return "";
  const m = String(Math.round((new Date(startsAt).getTime() - new Date(reminderAt).getTime()) / 60000));
  return (["30", "60", "120", "1440"].includes(m) ? m : "") as AppointmentInput["reminderMinutes"];
}

export default async function AppointmentsPage({ searchParams }: PageProps<"/termine">) {
  const sp = await searchParams;
  const ctx = await requireWorkspace();
  const tzName = ctx.workspace.timezone;
  const view = sp.ansicht === "liste" ? "liste" : "kalender";
  const month = parseMonth(sp.monat, tzName);
  const grid = monthGridRange(month, tzName);
  const monthKey = (d: Date) => format(d, "yyyy-MM", { in: tz(tzName) });

  const selectedId = typeof sp.termin === "string" ? sp.termin : null;
  const wantsNew = sp.neu === "1";
  const [appointments, members, leads, selected] = await Promise.all([
    view === "kalender" ? listAppointmentsBetween(ctx, grid.start, grid.end) : listUpcomingAppointments(ctx, sp.vergangen === "1"),
    listMembers(ctx),
    selectedId || wantsNew ? leadOptions(ctx) : Promise.resolve([]),
    selectedId ? getAppointment(ctx, selectedId) : Promise.resolve(null),
  ]);
  const memberOptions = members.map((m) => ({ value: m.userId, label: m.name }));

  let dialog: React.ReactNode = null;
  if (selected) {
    dialog = (
      <AppointmentDialog
        key={selected.id}
        appointmentId={selected.id}
        currentStatus={selected.status}
        reminderInfo={
          selected.reminder_sent_at
            ? `Erinnerung gesendet am ${formatDateTime(selected.reminder_sent_at, tzName)}`
            : selected.reminder_at
              ? `Erinnerung geplant für ${formatDateTime(selected.reminder_at, tzName)}`
              : null
        }
        leads={leads}
        members={memberOptions}
        defaults={{
          title: selected.title,
          description: selected.description ?? "",
          location: selected.location ?? "",
          startsAt: isoToLocalInput(selected.starts_at, tzName),
          endsAt: isoToLocalInput(selected.ends_at, tzName),
          status: selected.status as AppointmentInput["status"],
          customerConfirmed: Boolean(selected.customer_confirmed_at),
          leadId: selected.lead_id ?? "",
          assignedTo: selected.assigned_to ?? "",
          reminderMinutes: reminderMinutes(selected.starts_at, selected.reminder_at),
        }}
      />
    );
  } else if (wantsNew) {
    const startDay = typeof sp.start === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.start) ? sp.start : null;
    const start = startDay
      ? new Date(localInputToIso(`${startDay}T09:00`, tzName))
      : nextFullHour(24);
    const leadId = typeof sp.lead === "string" && leads.some((l) => l.value === sp.lead) ? sp.lead : "";
    const lead = leads.find((l) => l.value === leadId);
    dialog = (
      <AppointmentDialog
        key="new"
        appointmentId={null}
        leads={leads}
        members={memberOptions}
        defaults={{
          title: lead ? `Vor-Ort-Termin: ${lead.label.split(" · ")[0]}` : "",
          description: "",
          location: "",
          startsAt: isoToLocalInput(start, tzName),
          endsAt: isoToLocalInput(addHours(start, 1), tzName),
          status: "proposed",
          customerConfirmed: false,
          leadId,
          assignedTo: "",
          reminderMinutes: "60",
        }}
      />
    );
  }

  const newHref = `/termine?${new URLSearchParams({ ...(view === "liste" ? { ansicht: "liste" } : { monat: monthKey(month) }), neu: "1" })}`;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Termine"
        description="Vor-Ort-Termine planen. Gebucht ist ein Termin erst nach ausdrücklicher Bestätigung durch den Kunden."
        actions={
          <>
            <ViewToggle basePath="/termine" active={view} params={sp}
              views={[{ key: "kalender", label: "Kalender", icon: CalendarDays }, { key: "liste", label: "Liste", icon: List }]} />
            <Button asChild><Link href={newHref}><Plus /> Termin</Link></Button>
          </>
        }
      />
      {view === "kalender" ? (
        <MonthCalendar
          month={month}
          gridStart={grid.start}
          gridEnd={grid.end}
          appointments={appointments}
          timeZone={tzName}
          prevHref={`/termine?monat=${monthKey(grid.prev)}`}
          nextHref={`/termine?monat=${monthKey(grid.next)}`}
          todayHref="/termine"
        />
      ) : appointments.length === 0 ? (
        <EmptyState icon={CalendarDays} title="Keine anstehenden Termine"
          description="Schlagen Sie einem Kunden einen Termin vor und markieren Sie ihn nach Zusage als bestätigt."
          action={<Button variant="outline" asChild><Link href="/termine?ansicht=liste&vergangen=1">Vergangene Termine anzeigen</Link></Button>} />
      ) : (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Link href={sp.vergangen === "1" ? "/termine?ansicht=liste" : "/termine?ansicht=liste&vergangen=1"}
              className="text-sm text-primary hover:underline">
              {sp.vergangen === "1" ? "Nur anstehende anzeigen" : "Alle inkl. vergangener anzeigen"}
            </Link>
          </div>
          <div className="rounded-3xl bg-card shadow-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Zeit</TableHead>
                  <TableHead>Termin</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden md:table-cell">Verantwortlich</TableHead>
                  <TableHead className="hidden lg:table-cell">Erinnerung</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {appointments.map((a) => (
                  <TableRow key={a.id} className="relative">
                    <TableCell className="whitespace-nowrap tabular">
                      {formatDateTime(a.starts_at, tzName)}<span className="text-muted-foreground">–{formatTime(a.ends_at, tzName)}</span>
                    </TableCell>
                    <TableCell>
                      <Link href={`/termine?ansicht=liste&termin=${a.id}`} className="font-medium after:absolute after:inset-0 hover:underline">{a.title}</Link>
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        {[a.lead?.name, a.location].filter(Boolean).join(" · ") || "—"} <DemoBadge show={a.is_demo} />
                      </span>
                    </TableCell>
                    <TableCell><StatusBadge map={APPOINTMENT_STATUS} value={a.status} /></TableCell>
                    <TableCell className="hidden md:table-cell">{memberName(members, a.assigned_to) ?? "—"}</TableCell>
                    <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                      {a.reminder_sent_at ? "Gesendet" : a.reminder_at ? `Geplant ${formatDateTime(a.reminder_at, tzName)}` : "Keine"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
      {dialog}
    </div>
  );
}
