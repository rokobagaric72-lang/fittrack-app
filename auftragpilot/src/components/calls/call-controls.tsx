"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Link2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CALL_STATUS, CALL_STATUSES, type CallStatus } from "@/config/labels";
import { linkCallToLeadAction, updateCallStatusAction } from "@/server/actions/calls";

export function CallStatusSelect({ id, status }: { id: string; status: string }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  return (
    <Select
      value={status}
      disabled={pending}
      onValueChange={(v) =>
        startTransition(async () => {
          const r = await updateCallStatusAction({ id, status: v as CallStatus });
          if (r.ok) {
            toast.success(`Status: ${CALL_STATUS[v as CallStatus].label}`);
            router.refresh();
          } else toast.error(r.error);
        })
      }
    >
      <SelectTrigger className="w-56" aria-label="Status ändern">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {CALL_STATUSES.map((s) => (
          <SelectItem key={s} value={s}>
            {CALL_STATUS[s].label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function LinkLeadControl({ callId, leads }: { callId: string; leads: { value: string; label: string }[] }) {
  const [leadId, setLeadId] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  if (leads.length === 0) return <p className="text-sm text-muted-foreground">Noch keine Leads vorhanden.</p>;
  return (
    <div className="flex flex-col gap-2">
      <Select value={leadId} onValueChange={setLeadId}>
        <SelectTrigger aria-label="Lead auswählen">
          <SelectValue placeholder="Bestehenden Lead wählen" />
        </SelectTrigger>
        <SelectContent>
          {leads.map((l) => (
            <SelectItem key={l.value} value={l.value}>
              {l.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        variant="outline"
        disabled={!leadId || pending}
        onClick={() =>
          startTransition(async () => {
            const r = await linkCallToLeadAction({ callId, leadId });
            if (r.ok) {
              toast.success(r.message ?? "Verknüpft");
              router.refresh();
            } else toast.error(r.error);
          })
        }
      >
        {pending ? <Loader2 className="animate-spin" /> : <Link2 />} Verknüpfen
      </Button>
    </div>
  );
}
