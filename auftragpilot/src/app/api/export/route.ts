import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { getWorkspaceContext } from "@/server/auth/context";
import { can } from "@/server/auth/permissions";
import { audit } from "@/server/audit";

/** Vollständiger Datenexport des aktiven Workspaces (nur Inhaber, RLS-geschützt). */
export async function GET() {
  const ctx = await getWorkspaceContext();
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!can(ctx.role, "data.export")) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (!rateLimit(`export:${ctx.workspace.id}`, 5, 60 * 60_000).ok) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }
  const ws = ctx.workspace.id;
  const sb = ctx.supabase;
  const tables = [
    "leads", "calls", "appointments", "callback_tasks", "offers", "activities", "integrations",
    "assistant_settings", "subscriptions", "usage_records", "audit_logs", "workspace_invitations",
  ] as const;
  const out: Record<string, unknown> = {
    exported_at: new Date().toISOString(),
    format: "auftragpilot-export/v1",
  };
  const { data: workspace } = await sb.from("workspaces").select("*").eq("id", ws).single();
  out.workspace = workspace;
  const { data: members } = await sb.from("workspace_members").select("role, created_at, profile:profiles(full_name, email)").eq("workspace_id", ws);
  out.members = members;
  for (const t of tables) {
    const { data, error } = await sb.from(t).select("*").eq("workspace_id", ws).limit(100_000);
    if (error) return NextResponse.json({ error: "export_failed" }, { status: 500 });
    // Token-Hashes von Einladungen nicht exportieren
    out[t] = t === "workspace_invitations" ? (data ?? []).map((r) => ({ ...r, token_hash: undefined })) : data;
  }
  await audit(ctx, "data.exported", "workspace", ws);
  const filename = `auftragpilot-export-${new Date().toISOString().slice(0, 10)}.json`;
  return new NextResponse(JSON.stringify(out, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "no-store",
    },
  });
}
