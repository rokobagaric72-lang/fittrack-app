import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import type { Database } from "@/types/database";

export type Client = SupabaseClient<Database>;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

/** Integrationstests laufen nur, wenn eine (lokale) Supabase-Instanz konfiguriert ist. */
export const hasSupabase = Boolean(url && anonKey && serviceKey);

export function adminClient(): Client {
  return createClient<Database>(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function anonClient(): Client {
  return createClient<Database>(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

export type TestUser = { id: string; email: string; password: string; client: Client };

export async function createTestUser(label: string): Promise<TestUser> {
  const email = `test-${label}-${randomUUID().slice(0, 8)}@example.test`;
  const password = `Pw-${randomUUID()}-1a`;
  const admin = adminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: `Test ${label}` },
  });
  if (error || !data.user) throw error ?? new Error("createUser fehlgeschlagen");
  const client = anonClient();
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  return { id: data.user.id, email, password, client };
}

export async function createWorkspaceFor(user: TestUser, name: string): Promise<string> {
  const { data, error } = await user.client.rpc("create_workspace", {
    p_name: name,
    p_contact_name: "Inhaber",
    p_email: user.email,
    p_phone: "+49 30 123456",
    p_trade: "shk",
    p_timezone: "Europe/Berlin",
  });
  if (error || !data) throw error ?? new Error("create_workspace fehlgeschlagen");
  return data;
}

export async function deleteTestUsers(users: TestUser[], workspaceIds: string[] = []) {
  const admin = adminClient();
  if (workspaceIds.length) await admin.from("workspaces").delete().in("id", workspaceIds);
  for (const u of users) await admin.auth.admin.deleteUser(u.id);
}
