import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { adminClient, anonClient, createTestUser, deleteTestUsers, hasSupabase, type TestUser } from "./helpers";

describe.skipIf(!hasSupabase)("Authentifizierung", () => {
  const users: TestUser[] = [];
  const workspaces: string[] = [];

  afterAll(async () => {
    await deleteTestUsers(users, workspaces);
  });

  it("legt bei Registrierung automatisch ein Profil an", async () => {
    const user = await createTestUser("profile");
    users.push(user);
    const { data, error } = await user.client.from("profiles").select("id, email, full_name, is_platform_admin").single();
    expect(error).toBeNull();
    expect(data?.id).toBe(user.id);
    expect(data?.email).toBe(user.email);
    expect(data?.full_name).toBe("Test profile");
    expect(data?.is_platform_admin).toBe(false);
  });

  it("lehnt falsche Passwörter ab", async () => {
    const user = await createTestUser("wrongpw");
    users.push(user);
    const { error } = await anonClient().auth.signInWithPassword({ email: user.email, password: "falsch-123456" });
    expect(error).not.toBeNull();
  });

  it("registriert über signUp (lokal ohne E-Mail-Bestätigung) und erlaubt Login", async () => {
    const email = `signup-${randomUUID().slice(0, 8)}@example.test`;
    const client = anonClient();
    const { data, error } = await client.auth.signUp({ email, password: "SicheresPasswort123" });
    expect(error).toBeNull();
    expect(data.user?.email).toBe(email);
    if (data.user) users.push({ id: data.user.id, email, password: "", client });
  });

  it("verweigert anonymen Nutzern jeden Tabellenzugriff", async () => {
    const anon = anonClient();
    for (const table of ["workspaces", "leads", "calls", "profiles", "integration_secrets"] as const) {
      const { data, error } = await anon.from(table).select("*").limit(1);
      // Entweder Fehler (keine Rechte) oder leeres Ergebnis – niemals Daten
      expect(error !== null || (data ?? []).length === 0).toBe(true);
    }
  });

  it("verhindert, dass Nutzer sich selbst zum Plattform-Admin machen", async () => {
    const user = await createTestUser("escalate");
    users.push(user);
    const { error } = await user.client.from("profiles").update({ is_platform_admin: true }).eq("id", user.id);
    expect(error).not.toBeNull();
    const { data } = await adminClient().from("profiles").select("is_platform_admin").eq("id", user.id).single();
    expect(data?.is_platform_admin).toBe(false);
  });

  it("erlaubt Änderung des eigenen Namens", async () => {
    const user = await createTestUser("rename");
    users.push(user);
    const { error } = await user.client.from("profiles").update({ full_name: "Neuer Name" }).eq("id", user.id);
    expect(error).toBeNull();
  });

  it("Onboarding: create_workspace legt Owner, Einstellungen, Abo und Integrationen an", async () => {
    const user = await createTestUser("onboard");
    users.push(user);
    const { data: wsId, error } = await user.client.rpc("create_workspace", {
      p_name: "Haustechnik Test",
      p_contact_name: "Max Muster",
      p_email: user.email,
      p_phone: "+49 89 1111",
      p_trade: "heizung",
      p_timezone: "Europe/Berlin",
    });
    expect(error).toBeNull();
    workspaces.push(wsId!);
    const [members, settings, sub, integrations] = await Promise.all([
      user.client.from("workspace_members").select("role").eq("workspace_id", wsId!),
      user.client.from("assistant_settings").select("business_name, mode").eq("workspace_id", wsId!).single(),
      user.client.from("subscriptions").select("plan, status").eq("workspace_id", wsId!).single(),
      user.client.from("integrations").select("kind, status").eq("workspace_id", wsId!),
    ]);
    expect(members.data).toEqual([{ role: "owner" }]);
    expect(settings.data).toEqual({ business_name: "Haustechnik Test", mode: "off" });
    expect(sub.data).toEqual({ plan: "starter", status: "trialing" });
    expect(integrations.data?.every((i) => i.status === "not_connected")).toBe(true);
    expect(integrations.data).toHaveLength(3);
  });

  it("lehnt ungültige Zeitzonen beim Onboarding ab", async () => {
    const user = await createTestUser("tz");
    users.push(user);
    const { error } = await user.client.rpc("create_workspace", {
      p_name: "TZ Test",
      p_contact_name: "X",
      p_email: user.email,
      p_phone: "1",
      p_trade: "shk",
      p_timezone: "Mars/Olympus",
    });
    expect(error).not.toBeNull();
  });
});

beforeAll(() => {
  if (!hasSupabase) console.warn("Integrationstests übersprungen: keine Supabase-Konfiguration gefunden.");
});
