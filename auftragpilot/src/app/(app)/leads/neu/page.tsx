import type { Metadata } from "next";
import { LeadForm } from "@/components/leads/lead-form";
import { PageHeader } from "@/components/shared/page-header";
import { requireWorkspace } from "@/server/auth/context";
import { listMembers } from "@/server/queries/members";

export const metadata: Metadata = { title: "Neuer Lead" };

export default async function NewLeadPage() {
  const ctx = await requireWorkspace();
  const members = await listMembers(ctx);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Neuer Lead" description="Erfassen Sie eine Kundenanfrage manuell." />
      <LeadForm members={members.map((m) => ({ value: m.userId, label: m.name }))} />
    </div>
  );
}
