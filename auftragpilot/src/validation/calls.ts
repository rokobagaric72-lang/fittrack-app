import { z } from "zod";
import { CALL_OUTCOMES, CALL_STATUSES } from "@/config/labels";
import { localDateTime, optionalText, optionalUuid, phoneSchema } from "./common";

export const callSchema = z
  .object({
    callerName: optionalText(160),
    callerPhone: phoneSchema,
    startedAt: localDateTime,
    durationMinutes: z.string().regex(/^\d{0,4}$/, "Dauer in ganzen Minuten"),
    direction: z.enum(["inbound", "outbound"]),
    outcome: z.enum(CALL_OUTCOMES),
    status: z.enum(CALL_STATUSES),
    summary: optionalText(10000),
    transcript: optionalText(100000),
    transcriptConsent: z.boolean(),
    leadId: optionalUuid,
  })
  .refine((v) => v.transcript === "" || v.transcriptConsent, {
    path: ["transcriptConsent"],
    message: "Ein Transkript darf nur mit dokumentierter Einwilligung gespeichert werden.",
  })
  .refine((v) => v.callerName !== "" || v.callerPhone !== "", {
    path: ["callerPhone"],
    message: "Bitte Name oder Telefonnummer angeben",
  });
export type CallInput = z.infer<typeof callSchema>;
