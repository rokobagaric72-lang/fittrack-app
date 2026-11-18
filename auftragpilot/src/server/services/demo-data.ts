import "server-only";
import { addDays, addHours, subDays, subHours, subMinutes } from "date-fns";
import type { WorkspaceContext } from "@/server/auth/context";
import { throwDb } from "@/server/errors";

/**
 * Klar gekennzeichnete Demo-Daten (is_demo = true) zum Ausprobieren.
 * Fiktive Personen mit Telefonnummern aus dem für Fiktion reservierten Bereich
 * (+49 30 23125xxx); sie werden nie automatisch angelegt, nur auf Knopfdruck.
 */
const DEMO_LEADS = [
  { name: "Erika Beispiel (Demo)", phone: "+49 30 23125001", trade: "heizung", urgency: "emergency", status: "new", source: "phone",
    problem: "Heizung komplett ausgefallen, Altbau, zwei Kleinkinder im Haushalt.", city: "Berlin", postal: "10115", street: "Musterstraße 1" },
  { name: "Max Mustermann (Demo)", phone: "+49 30 23125002", trade: "sanitaer", urgency: "high", status: "contacted", source: "phone",
    problem: "Tropfender Wasserhahn in der Küche und Spülkasten läuft nach.", city: "Berlin", postal: "10117", street: "Beispielweg 5" },
  { name: "Hausverwaltung Demo GmbH", phone: "+49 30 23125003", trade: "klima", urgency: "normal", status: "appointment_scheduled", source: "website",
    problem: "Wartung von drei Split-Klimageräten im Büro gewünscht.", city: "Potsdam", postal: "14467", street: "Demoallee 12" },
  { name: "Familie Test (Demo)", phone: "+49 30 23125004", trade: "sanitaer", urgency: "normal", status: "offer_created", source: "manual",
    problem: "Badsanierung: bodengleiche Dusche, neues WC, Waschtisch.", city: "Berlin", postal: "12043", street: "Probegasse 3" },
  { name: "Jonas Probe (Demo)", phone: "+49 30 23125005", trade: "heizung", urgency: "low", status: "won", source: "website",
    problem: "Beratung zum Austausch der Gastherme gegen Wärmepumpe.", city: "Berlin", postal: "13353", street: "Teststraße 8" },
  { name: "Sabine Muster (Demo)", phone: "+49 30 23125006", trade: "sanitaer", urgency: "normal", status: "lost", source: "phone",
    problem: "Verstopfter Abfluss im Keller.", city: "Berlin", postal: "10437", street: "Demoplatz 2" },
] as const;

export async function loadDemoData(ctx: WorkspaceContext) {
  const ws = ctx.workspace.id;
  const sb = ctx.supabase;
  const now = new Date();

  const { data: leads, error } = await sb
    .from("leads")
    .insert(
      DEMO_LEADS.map((l, i) => ({
        workspace_id: ws,
        name: l.name,
        phone: l.phone,
        trade: l.trade,
        urgency: l.urgency,
        status: l.status,
        source: l.source,
        problem_description: l.problem,
        city: l.city,
        postal_code: l.postal,
        street: l.street,
        is_demo: true,
        created_by: ctx.user.id,
        created_at: subDays(now, i * 2).toISOString(),
      })),
    )
    .select("id, name, phone");
  if (error || !leads) throwDb(error);

  const outcomes = ["answered", "answered", "missed", "answered", "voicemail", "answered", "missed", "answered", "answered", "missed"] as const;
  const calls = outcomes.map((outcome, i) => {
    const lead = leads[i % leads.length];
    return {
      workspace_id: ws,
      lead_id: i < leads.length ? lead.id : null,
      caller_name: lead.name,
      caller_phone: lead.phone,
      started_at: subMinutes(subHours(now, i * 13 + 1), i * 7).toISOString(),
      duration_seconds: outcome === "answered" ? 90 + i * 31 : 0,
      outcome,
      status: outcome === "missed" ? ("callback_required" as const) : i % 3 === 0 ? ("processed" as const) : ("new" as const),
      summary:
        outcome === "answered"
          ? `Demo-Gespräch: ${DEMO_LEADS[i % DEMO_LEADS.length].problem}`
          : outcome === "voicemail"
            ? "Demo: Nachricht auf der Mailbox hinterlassen, bittet um Rückruf."
            : null,
      source: "demo" as const,
      is_demo: true,
      created_by: ctx.user.id,
    };
  });
  const { error: callErr } = await sb.from("calls").insert(calls);
  if (callErr) throwDb(callErr);

  const { error: cbErr } = await sb.from("callback_tasks").insert([
    { workspace_id: ws, lead_id: leads[0].id, title: "Rückruf wegen Heizungsausfall", contact_name: leads[0].name,
      phone: leads[0].phone, due_at: addHours(now, 1).toISOString(), priority: "emergency", is_demo: true, created_by: ctx.user.id },
    { workspace_id: ws, lead_id: leads[1].id, title: "Termin für Reparatur abstimmen", contact_name: leads[1].name,
      phone: leads[1].phone, due_at: subHours(now, 3).toISOString(), priority: "high", is_demo: true, created_by: ctx.user.id },
  ]);
  if (cbErr) throwDb(cbErr);

  const start = addDays(now, 2);
  start.setUTCHours(8, 0, 0, 0);
  const { error: apErr } = await sb.from("appointments").insert([
    { workspace_id: ws, lead_id: leads[2].id, title: "Klimawartung vor Ort (Demo)", location: "Demoallee 12, 14467 Potsdam",
      starts_at: start.toISOString(), ends_at: addHours(start, 2).toISOString(), status: "confirmed",
      customer_confirmed_at: now.toISOString(), is_demo: true, created_by: ctx.user.id },
    { workspace_id: ws, lead_id: leads[1].id, title: "Reparatur Wasserhahn (Vorschlag, Demo)", location: "Beispielweg 5, 10117 Berlin",
      starts_at: addDays(start, 1).toISOString(), ends_at: addHours(addDays(start, 1), 1).toISOString(), status: "proposed",
      is_demo: true, created_by: ctx.user.id },
  ]);
  if (apErr) throwDb(apErr);

  const { error: ofErr } = await sb.from("offers").insert([
    { workspace_id: ws, lead_id: leads[3].id, customer_name: leads[3].name, title: "Badsanierung komplett (Demo)",
      amount_cents: 1845000, offer_date: subDays(now, 10).toISOString().slice(0, 10),
      follow_up_date: subDays(now, 1).toISOString().slice(0, 10), status: "open", is_demo: true, created_by: ctx.user.id },
    { workspace_id: ws, lead_id: leads[4].id, customer_name: leads[4].name, title: "Wärmepumpe inkl. Montage (Demo)",
      amount_cents: 2290000, offer_date: subDays(now, 20).toISOString().slice(0, 10), status: "accepted",
      is_demo: true, created_by: ctx.user.id },
  ]);
  if (ofErr) throwDb(ofErr);
}

export async function clearDemoData(ctx: WorkspaceContext) {
  const ws = ctx.workspace.id;
  for (const table of ["offers", "appointments", "callback_tasks", "calls", "leads"] as const) {
    const { error } = await ctx.supabase.from(table).delete().eq("workspace_id", ws).eq("is_demo", true);
    if (error) throwDb(error);
  }
}

export async function hasDemoData(ctx: WorkspaceContext): Promise<boolean> {
  const { count } = await ctx.supabase
    .from("leads")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", ctx.workspace.id)
    .eq("is_demo", true);
  return (count ?? 0) > 0;
}
