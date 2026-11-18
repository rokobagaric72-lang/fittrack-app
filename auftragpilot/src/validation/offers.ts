import { z } from "zod";
import { OFFER_STATUSES } from "@/config/labels";
import { parseEuroToCents } from "@/lib/format";
import { optionalDate, optionalText, optionalUuid } from "./common";

export const offerSchema = z.object({
  customerName: z.string().trim().min(1, "Bitte Kunden angeben").max(160),
  title: z.string().trim().min(1, "Bitte Bezeichnung angeben").max(200),
  amount: z
    .string()
    .trim()
    .refine((v) => parseEuroToCents(v) !== null, "Bitte Betrag angeben, z. B. 1.250,00"),
  offerDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Bitte Datum angeben"),
  followUpDate: optionalDate,
  status: z.enum(OFFER_STATUSES),
  notes: optionalText(5000),
  leadId: optionalUuid,
});
export type OfferInput = z.infer<typeof offerSchema>;
