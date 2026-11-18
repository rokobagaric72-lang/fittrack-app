import { createHash, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  adminClient,
  createTestUser,
  createWorkspaceFor,
  deleteTestUsers,
  hasSupabase,
  type TestUser,
} from "./helpers";

/**
 * Abnahmekriterium: Zwei verschiedene Betriebe dürfen niemals gegenseitig ihre
 * Daten abrufen oder verändern können – geprüft direkt gegen Postgres-RLS.
 */
describe.skipIf(!hasSupabase)("Mandantentrennung (RLS)", () => {
  let ownerA: TestUser;
  let ownerB: TestUser;
  let memberA: TestUser;
  let wsA: string;
  let wsB: string;
  let leadA: string;
  let callA: string;

  beforeAll(async () => {
    ownerA = await createTestUser("ownerA");
    ownerB = await createTestUser("ownerB");
    memberA = await createTestUser("memberA");
    wsA = await createWorkspaceFor(ownerA, "Betrieb A");
    wsB = await createWorkspaceFor(ownerB, "Betrieb B");

    // memberA per Einladung in Betrieb A aufnehmen (echter Einladungsablauf)
    const token = randomUUID();
    const { error: invErr } = await ownerA.client.from("workspace_invitations").insert({
      workspace_id: wsA,
      email: memberA.email,
      role: "member",
      token_hash: createHash("sha256").update(token).digest("hex"),
      invited_by: ownerA.id,
    });
    expect(invErr).toBeNull();
    const { data: joined, error: accErr } = await memberA.client.rpc("accept_invitation", { p_token: token });
    expect(accErr).toBeNull();
    expect(joined).toBe(wsA);

    const { data: lead, error } = await ownerA.client
      .from("leads")
      .insert({ workspace_id: wsA, name: "Kunde A", phone: "+49 30 1", urgency: "normal", created_by: ownerA.id })
      .select("id")
      .single();
    expect(error).toBeNull();
    leadA = lead!.id;

    const { data: call, error: callErr } = await ownerA.client
      .from("calls")
      .insert({ workspace_id: wsA, caller_name: "Kunde A", lead_id: leadA, summary: "Heizung defekt" })
      .select("id")
      .single();
    expect(callErr).toBeNull();
    callA = call!.id;
  });

  afterAll(async () => {
    await deleteTestUsers([ownerA, ownerB, memberA].filter(Boolean), [wsA, wsB].filter(Boolean));
  });

  it("Betrieb B sieht weder Workspace, Leads, Anrufe noch Aktivitäten von A", async () => {
    const c = ownerB.client;
    const [ws, leads, calls, acts, members, settings, subs, usage] = await Promise.all([
      c.from("workspaces").select("id").eq("id", wsA),
      c.from("leads").select("id").eq("workspace_id", wsA),
      c.from("calls").select("id").eq("id", callA),
      c.from("activities").select("id").eq("workspace_id", wsA),
      c.from("workspace_members").select("id").eq("workspace_id", wsA),
      c.from("assistant_settings").select("workspace_id").eq("workspace_id", wsA),
      c.from("subscriptions").select("id").eq("workspace_id", wsA),
      c.from("usage_records").select("id").eq("workspace_id", wsA),
    ]);
    for (const r of [ws, leads, calls, acts, members, settings, subs, usage]) {
      expect(r.error).toBeNull();
      expect(r.data).toEqual([]);
    }
  });

  it("Betrieb B sieht ohne Filter ausschließlich eigene Datensätze", async () => {
    const { data } = await ownerB.client.from("leads").select("workspace_id");
    expect((data ?? []).every((l) => l.workspace_id === wsB)).toBe(true);
    const { data: wss } = await ownerB.client.from("workspaces").select("id");
    expect(wss?.map((w) => w.id)).toEqual([wsB]);
  });

  it("Betrieb B kann Leads von A weder ändern noch löschen", async () => {
    const upd = await ownerB.client.from("leads").update({ name: "gehackt" }).eq("id", leadA).select("id");
    expect(upd.data ?? []).toEqual([]);
    const del = await ownerB.client.from("leads").delete().eq("id", leadA).select("id");
    expect(del.data ?? []).toEqual([]);
    const { data } = await adminClient().from("leads").select("name").eq("id", leadA).single();
    expect(data?.name).toBe("Kunde A");
  });

  it("Betrieb B kann keine Daten in Workspace A anlegen", async () => {
    const { error } = await ownerB.client.from("leads").insert({ workspace_id: wsA, name: "Fremd" });
    expect(error).not.toBeNull();
    const { error: callErr } = await ownerB.client.from("calls").insert({ workspace_id: wsA, caller_name: "x" });
    expect(callErr).not.toBeNull();
  });

  it("verhindert Verknüpfungen über Mandantengrenzen (Composite Foreign Key)", async () => {
    // B versucht, in seinem Workspace einen Anruf mit Lead von A zu verknüpfen
    const { error } = await ownerB.client
      .from("calls")
      .insert({ workspace_id: wsB, caller_name: "x", lead_id: leadA });
    expect(error).not.toBeNull();
    expect(error?.code).toBe("23503");
  });

  it("verhindert das Verschieben von Datensätzen in einen anderen Workspace", async () => {
    // Eigentümer von A wird zusätzlich Mitglied in B – workspace_id bleibt trotzdem unveränderlich
    const admin = adminClient();
    await admin.from("workspace_members").insert({ workspace_id: wsB, user_id: ownerA.id, role: "member" });
    const { error } = await ownerA.client.from("leads").update({ workspace_id: wsB }).eq("id", leadA);
    expect(error).not.toBeNull();
    await admin.from("workspace_members").delete().eq("workspace_id", wsB).eq("user_id", ownerA.id);
  });

  it("Geheimnisse (integration_secrets) sind für Nutzer unsichtbar", async () => {
    const admin = adminClient();
    const { data: integ } = await admin
      .from("integrations")
      .select("id")
      .eq("workspace_id", wsA)
      .eq("kind", "telephony")
      .single();
    await admin
      .from("integration_secrets")
      .upsert({ integration_id: integ!.id, workspace_id: wsA, webhook_secret_encrypted: "v1.x.y.z" });
    const { data, error } = await ownerA.client.from("integration_secrets").select("*");
    expect(error !== null || (data ?? []).length === 0).toBe(true);
  });

  it("Benachrichtigungen anderer Nutzer sind unsichtbar", async () => {
    // Dringender Lead durch memberA → Benachrichtigung an ownerA (Trigger)
    const { error } = await memberA.client
      .from("leads")
      .insert({ workspace_id: wsA, name: "Notfall Rohrbruch", urgency: "emergency", created_by: memberA.id });
    expect(error).toBeNull();
    const own = await ownerA.client.from("notifications").select("user_id, type").eq("workspace_id", wsA);
    expect(own.data?.some((n) => n.type === "urgent_inquiry")).toBe(true);
    expect(own.data?.every((n) => n.user_id === ownerA.id)).toBe(true);
    const foreign = await ownerB.client.from("notifications").select("id").eq("workspace_id", wsA);
    expect(foreign.data).toEqual([]);
  });

  it("Rollen: Mitarbeiter darf Leads anlegen, aber nicht löschen; Workspace nicht ändern", async () => {
    const { data: lead, error } = await memberA.client
      .from("leads")
      .insert({ workspace_id: wsA, name: "Von Mitarbeiter" })
      .select("id")
      .single();
    expect(error).toBeNull();
    const del = await memberA.client.from("leads").delete().eq("id", lead!.id).select("id");
    expect(del.data ?? []).toEqual([]);
    const ws = await memberA.client.from("workspaces").update({ name: "Umbenannt" }).eq("id", wsA).select("id");
    expect(ws.data ?? []).toEqual([]);
    const inv = await memberA.client
      .from("workspace_invitations")
      .insert({ workspace_id: wsA, email: "x@example.test", token_hash: randomUUID() });
    expect(inv.error).not.toBeNull();
  });

  it("Rollen: Mitarbeiter kann sich nicht selbst zum Inhaber befördern", async () => {
    const { data } = await memberA.client
      .from("workspace_members")
      .update({ role: "owner" })
      .eq("workspace_id", wsA)
      .eq("user_id", memberA.id)
      .select("id");
    expect(data ?? []).toEqual([]);
  });

  it("Der letzte Inhaber kann nicht entfernt werden", async () => {
    const { error } = await ownerA.client
      .from("workspace_members")
      .update({ role: "member" })
      .eq("workspace_id", wsA)
      .eq("user_id", ownerA.id);
    expect(error).not.toBeNull();
  });

  it("Einladungen gelten nur für die eingeladene E-Mail-Adresse", async () => {
    const token = randomUUID();
    await ownerA.client.from("workspace_invitations").insert({
      workspace_id: wsA,
      email: "jemand-anderes@example.test",
      token_hash: createHash("sha256").update(token).digest("hex"),
    });
    const { error } = await ownerB.client.rpc("accept_invitation", { p_token: token });
    expect(error).not.toBeNull();
    const { data } = await ownerB.client.from("workspaces").select("id").eq("id", wsA);
    expect(data).toEqual([]);
  });

  it("Nutzer können keine Anrufe als 'provider' (Webhook-Quelle) fälschen", async () => {
    const { error } = await ownerA.client
      .from("calls")
      .insert({ workspace_id: wsA, caller_name: "x", source: "provider", provider: "fake" });
    expect(error).not.toBeNull();
  });

  it("Abos können nicht durch Nutzer manipuliert werden", async () => {
    const { data } = await ownerA.client
      .from("subscriptions")
      .update({ plan: "business", status: "active" })
      .eq("workspace_id", wsA)
      .select("id");
    expect(data ?? []).toEqual([]);
    const { data: sub } = await adminClient().from("subscriptions").select("plan").eq("workspace_id", wsA).single();
    expect(sub?.plan).toBe("starter");
  });
});
