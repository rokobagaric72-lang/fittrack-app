"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { handleActionResult } from "@/components/forms/server-errors";
import { addLeadNoteAction } from "@/server/actions/leads";
import { leadNoteSchema, type LeadNoteInput } from "@/validation/leads";

export function LeadNoteForm({ leadId }: { leadId: string }) {
  const form = useForm<LeadNoteInput>({ resolver: zodResolver(leadNoteSchema), defaultValues: { leadId, message: "" } });
  const { errors, isSubmitting } = form.formState;
  return (
    <form method="post"
      onSubmit={form.handleSubmit(async (values) => {
        if (handleActionResult(await addLeadNoteAction(values), form.setError)) form.reset({ leadId, message: "" });
      })}
      className="space-y-2"
      noValidate
    >
      <label htmlFor="note" className="sr-only">
        Notiz
      </label>
      <Textarea id="note" rows={3} placeholder="Notiz hinzufügen …" aria-invalid={errors.message ? true : undefined}
        {...form.register("message")} />
      {errors.message && <p className="text-xs text-destructive">{errors.message.message}</p>}
      <Button type="submit" size="sm" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="animate-spin" />}
        Notiz speichern
      </Button>
    </form>
  );
}
