import type { Metadata } from "next";
import { CallForm } from "@/components/calls/call-form";
import { PageHeader } from "@/components/shared/page-header";
import { isoToLocalInput } from "@/lib/dates";
import { requireWorkspace } from "@/server/auth/context";
import { leadOptions } from "@/server/queries/leads";

export const metadata: Metadata = { title: "Anruf erfassen" };

export default async function NewCallPage({ searchParams }: PageProps<"/anrufe/neu">) {
  const sp = await searchParams;
  const ctx = await requireWorkspace();
  const [leads, { data: settings }] = await Promise.all([
    leadOptions(ctx),
    ctx.supabase.from("assistant_settings").select("record_transcripts").eq("workspace_id", ctx.workspace.id).single(),
  ]);
  const leadId = typeof sp.lead === "string" && leads.some((l) => l.value === sp.lead) ? sp.lead : "";
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Anruf erfassen" description="Manuelle Erfassung eines Telefonats." />
      <CallForm
        leads={leads}
        transcriptsEnabled={Boolean(settings?.record_transcripts)}
        defaults={{
          callerName: "",
          callerPhone: "",
          startedAt: isoToLocalInput(new Date(), ctx.workspace.timezone),
          durationMinutes: "",
          direction: "inbound",
          outcome: "answered",
          status: "new",
          summary: "",
          transcript: "",
          transcriptConsent: false,
          leadId,
        }}
      />
    </div>
  );
}
