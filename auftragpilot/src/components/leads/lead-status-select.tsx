"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LEAD_STATUS, LEAD_STATUSES, type LeadStatus } from "@/config/labels";
import { updateLeadStatusAction } from "@/server/actions/leads";

export function LeadStatusSelect({ id, status }: { id: string; status: string }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  return (
    <Select
      value={status}
      disabled={pending}
      onValueChange={(v) =>
        startTransition(async () => {
          const r = await updateLeadStatusAction({ id, status: v as LeadStatus });
          if (r.ok) {
            toast.success(`Status: ${LEAD_STATUS[v as LeadStatus].label}`);
            router.refresh();
          } else toast.error(r.error);
        })
      }
    >
      <SelectTrigger className="w-52" aria-label="Status ändern">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {LEAD_STATUSES.map((s) => (
          <SelectItem key={s} value={s}>
            {LEAD_STATUS[s].label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
