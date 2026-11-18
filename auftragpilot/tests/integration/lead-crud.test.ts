import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestUser, createWorkspaceFor, deleteTestUsers, hasSupabase, type TestUser } from "./helpers";

describe.skipIf(!hasSupabase)("Lead-CRUD", () => {
  let owner: TestUser;
  let ws: string;
  let leadId: string;

  beforeAll(async () => {
    owner = await createTestUser("leadcrud");
    ws = await createWorkspaceFor(owner, "CRUD Betrieb");
  });
  afterAll(async () => {
    await deleteTestUsers([owner], [ws]);
  });

  it("legt einen Lead an (Create) und protokolliert Aktivität + Nutzung", async () => {
    const { data, error } = await owner.client
      .from("leads")
      .insert({
        workspace_id: ws,
        name: "Anna Anfrage",
        phone: "+49 40 123",
        trade: "heizung",
        urgency: "high",
        source: "phone",
        problem_description: "Kein Warmwasser",
        created_by: owner.id,
      })
      .select("*")
      .single();
    expect(error).toBeNull();
    expect(data?.status).toBe("new");
    leadId = data!.id;
    const { data: acts } = await owner.client.from("activities").select("type").eq("lead_id", leadId);
    expect(acts?.map((a) => a.type)).toContain("lead_created");
    const { data: usage } = await owner.client.from("usage_records").select("metric").eq("source_id", leadId);
    expect(usage).toEqual([{ metric: "lead" }]);
  });

  it("liest und sucht Leads (Read)", async () => {
    const { data } = await owner.client.from("leads").select("id, name").eq("workspace_id", ws).ilike("name", "%anfrage%");
    expect(data).toEqual([{ id: leadId, name: "Anna Anfrage" }]);
  });

  it("aktualisiert Status und Zuständigkeit (Update) mit Historie", async () => {
    const { error } = await owner.client
      .from("leads")
      .update({ status: "contacted", assigned_to: owner.id })
      .eq("id", leadId);
    expect(error).toBeNull();
    const { data: acts } = await owner.client
      .from("activities")
      .select("type, message")
      .eq("lead_id", leadId)
      .order("created_at");
    const types = acts?.map((a) => a.type) ?? [];
    expect(types).toContain("lead_status_changed");
    expect(types).toContain("lead_assigned");
    expect(acts?.find((a) => a.type === "lead_status_changed")?.message).toBe("Status geändert: Neu → Kontaktiert");
  });

  it("lehnt ungültige Werte per Constraint ab", async () => {
    const { error } = await owner.client.from("leads").update({ urgency: "sehr hoch" }).eq("id", leadId);
    expect(error?.code).toBe("23514");
    const { error: fkErr } = await owner.client
      .from("leads")
      .update({ assigned_to: "00000000-0000-0000-0000-000000000000" })
      .eq("id", leadId);
    expect(fkErr?.code).toBe("23503");
  });

  it("speichert Notizen nur mit eigenem Akteur", async () => {
    const ok = await owner.client.from("activities").insert({
      workspace_id: ws, lead_id: leadId, entity_type: "lead", entity_id: leadId, type: "note", message: "Rückruf vereinbart", actor_id: owner.id,
    });
    expect(ok.error).toBeNull();
    const forged = await owner.client.from("activities").insert({
      workspace_id: ws, lead_id: leadId, entity_type: "lead", entity_id: leadId, type: "lead_created", message: "gefälscht", actor_id: owner.id,
    });
    expect(forged.error).not.toBeNull();
  });

  it("löscht den Lead (Delete) samt Notizen; verknüpfte Anrufe bleiben erhalten", async () => {
    const { data: call } = await owner.client
      .from("calls")
      .insert({ workspace_id: ws, lead_id: leadId, caller_name: "Anna" })
      .select("id")
      .single();
    const { error } = await owner.client.from("leads").delete().eq("id", leadId);
    expect(error).toBeNull();
    const { data: lead } = await owner.client.from("leads").select("id").eq("id", leadId);
    expect(lead).toEqual([]);
    const { data: acts } = await owner.client.from("activities").select("id").eq("lead_id", leadId);
    expect(acts).toEqual([]);
    const { data: orphan } = await owner.client.from("calls").select("lead_id").eq("id", call!.id).single();
    expect(orphan?.lead_id).toBeNull();
  });

  it("Termine dürfen ohne Kundenbestätigung nicht als bestätigt gespeichert werden", async () => {
    const start = new Date(Date.now() + 86_400_000);
    const base = { workspace_id: ws, title: "Test", starts_at: start.toISOString(), ends_at: new Date(start.getTime() + 3_600_000).toISOString() };
    const bad = await owner.client.from("appointments").insert({ ...base, status: "confirmed" });
    expect(bad.error?.code).toBe("23514");
    const good = await owner.client.from("appointments").insert({ ...base, status: "confirmed", customer_confirmed_at: new Date().toISOString() });
    expect(good.error).toBeNull();
  });

  it("Transkripte erfordern dokumentierte Einwilligung", async () => {
    const bad = await owner.client.from("calls").insert({ workspace_id: ws, caller_name: "x", transcript: "Hallo" });
    expect(bad.error?.code).toBe("23514");
  });
});
