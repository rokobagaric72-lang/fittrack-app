import { z } from "zod";
import { LEAD_SOURCES, LEAD_STATUSES, TRADES, URGENCIES } from "@/config/labels";
import { optionalEmail, optionalText, optionalUuid, phoneSchema, postalCodeSchema } from "./common";

export const leadSchema = z.object({
  name: z.string().trim().min(1, "Bitte Namen angeben").max(160),
  phone: phoneSchema,
  email: optionalEmail,
  street: optionalText(160),
  postalCode: postalCodeSchema,
  city: optionalText(120),
  trade: z.enum(TRADES),
  problemDescription: optionalText(5000),
  urgency: z.enum(URGENCIES),
  source: z.enum(LEAD_SOURCES),
  status: z.enum(LEAD_STATUSES),
  assignedTo: optionalUuid,
});
export type LeadInput = z.infer<typeof leadSchema>;

export const leadStatusSchema = z.object({ id: z.uuid(), status: z.enum(LEAD_STATUSES) });

export const leadNoteSchema = z.object({
  leadId: z.uuid(),
  message: z.string().trim().min(1, "Bitte Notiz eingeben").max(5000),
});
export type LeadNoteInput = z.infer<typeof leadNoteSchema>;
