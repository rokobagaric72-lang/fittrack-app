import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CallForm } from "@/components/calls/call-form";
import { PageHeader } from "@/components/shared/page-header";
import { isoToLocalInput } from "@/lib/dates";
import type { CallInput } from "@/validation/calls";
import { requireWorkspace } from "@/server/auth/context";
import { getCall } from "@/server/queries/calls";
import { leadOptions } from "@/server/queries/leads";

export const metadata: Metadata = { title: "Anruf bearbeiten" };

export default async function EditCallPage({ params }: PageProps<"/anrufe/[id]/bearbeiten">) {
  const { id } = await params;
  const ctx = await requireWorkspace();
  const [data, leads, { data: settings }] = await Promise.all([
    getCall(ctx, id),
    leadOptions(ctx),
    ctx.supabase.from("assistant_settings").select("record_transcripts").eq("workspace_id", ctx.workspace.id).single(),
  ]);
  if (!data) notFound();
  const c = data.call;
  const defaults: CallInput = {
    callerName: c.caller_name ?? "",
    callerPhone: c.caller_phone ?? "",
    startedAt: isoToLocalInput(c.started_at, ctx.workspace.timezone),
    durationMinutes: String(Math.round(c.duration_seconds / 60)),
    direction: c.direction as CallInput["direction"],
    outcome: c.outcome as CallInput["outcome"],
    status: c.status as CallInput["status"],
    summary: c.summary ?? "",
    transcript: c.transcript ?? "",
    transcriptConsent: c.transcript_consent,
    leadId: c.lead_id ?? "",
  };
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Anruf bearbeiten" description={c.caller_name ?? c.caller_phone ?? undefined} />
      <CallForm callId={c.id} defaults={defaults} leads={leads}
        transcriptsEnabled={Boolean(settings?.record_transcripts) || Boolean(c.transcript)} />
    </div>
  );
}
