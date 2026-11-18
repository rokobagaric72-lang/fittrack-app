import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LeadForm } from "@/components/leads/lead-form";
import { PageHeader } from "@/components/shared/page-header";
import type { LeadInput } from "@/validation/leads";
import { requireWorkspace } from "@/server/auth/context";
import { getLead } from "@/server/queries/leads";
import { listMembers } from "@/server/queries/members";

export const metadata: Metadata = { title: "Lead bearbeiten" };

export default async function EditLeadPage({ params }: PageProps<"/leads/[id]/bearbeiten">) {
  const { id } = await params;
  const ctx = await requireWorkspace();
  const [data, members] = await Promise.all([getLead(ctx, id), listMembers(ctx)]);
  if (!data) notFound();
  const l = data.lead;
  const defaults: LeadInput = {
    name: l.name,
    phone: l.phone ?? "",
    email: l.email ?? "",
    street: l.street ?? "",
    postalCode: l.postal_code ?? "",
    city: l.city ?? "",
    trade: l.trade as LeadInput["trade"],
    problemDescription: l.problem_description ?? "",
    urgency: l.urgency as LeadInput["urgency"],
    source: l.source as LeadInput["source"],
    status: l.status as LeadInput["status"],
    assignedTo: l.assigned_to ?? "",
  };
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Lead bearbeiten" description={l.name} />
      <LeadForm leadId={l.id} defaults={defaults} members={members.map((m) => ({ value: m.userId, label: m.name }))} />
    </div>
  );
}
