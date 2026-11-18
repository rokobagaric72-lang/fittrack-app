import { z } from "zod";
import { APPOINTMENT_STATUSES, URGENCIES } from "@/config/labels";
import { localDateTime, optionalText, optionalUuid, phoneSchema } from "./common";

export const appointmentSchema = z
  .object({
    title: z.string().trim().min(1, "Bitte Titel angeben").max(160),
    description: optionalText(5000),
    location: optionalText(300),
    startsAt: localDateTime,
    endsAt: localDateTime,
    status: z.enum(APPOINTMENT_STATUSES),
    customerConfirmed: z.boolean(),
    leadId: optionalUuid,
    assignedTo: optionalUuid,
    reminderMinutes: z.enum(["", "30", "60", "120", "1440"]),
  })
  .refine((v) => v.endsAt > v.startsAt, { path: ["endsAt"], message: "Ende muss nach dem Beginn liegen" })
  .refine((v) => !["confirmed", "completed"].includes(v.status) || v.customerConfirmed, {
    path: ["customerConfirmed"],
    message: "Ein Termin gilt erst als gebucht, wenn der Kunde ihn ausdrücklich bestätigt hat.",
  });
export type AppointmentInput = z.infer<typeof appointmentSchema>;

export const callbackSchema = z.object({
  title: z.string().trim().min(1, "Bitte Titel angeben").max(160),
  contactName: optionalText(160),
  phone: phoneSchema,
  notes: optionalText(5000),
  dueAt: localDateTime,
  priority: z.enum(URGENCIES),
  leadId: optionalUuid,
  callId: optionalUuid,
  assignedTo: optionalUuid,
});
export type CallbackInput = z.infer<typeof callbackSchema>;
