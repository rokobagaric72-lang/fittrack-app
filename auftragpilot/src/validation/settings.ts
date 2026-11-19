import { z } from "zod";
import { TIMEZONES, WORKSPACE_TRADES } from "@/config/labels";
import { optionalEmail, optionalText, phoneSchema, postalCodeSchema } from "./common";
import { passwordSchema } from "./auth";

export const workspaceProfileSchema = z.object({
  name: z.string().trim().min(2, "Bitte Betriebsnamen angeben").max(120),
  contactName: optionalText(120),
  email: optionalEmail,
  phone: phoneSchema,
  trade: z.enum(WORKSPACE_TRADES),
  timezone: z.enum(TIMEZONES),
  street: optionalText(160),
  postalCode: postalCodeSchema,
  city: optionalText(120),
});
export type WorkspaceProfileInput = z.infer<typeof workspaceProfileSchema>;

export const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export const WEEKDAY_LABEL: Record<(typeof WEEKDAYS)[number], string> = {
  mon: "Montag", tue: "Dienstag", wed: "Mittwoch", thu: "Donnerstag", fri: "Freitag", sat: "Samstag", sun: "Sonntag",
};
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "HH:MM");
const daySchema = z
  .object({ open: z.boolean(), from: time, to: time })
  .refine((d) => !d.open || d.to > d.from, { message: "Ende muss nach Beginn liegen", path: ["to"] });
export const openingHoursSchema = z.object({
  mon: daySchema, tue: daySchema, wed: daySchema, thu: daySchema, fri: daySchema, sat: daySchema, sun: daySchema,
});
export type OpeningHoursInput = z.infer<typeof openingHoursSchema>;

export const inviteSchema = z.object({
  email: z.email("Bitte gültige E-Mail-Adresse eingeben").max(254),
  role: z.enum(["owner", "member"]),
});
export type InviteInput = z.infer<typeof inviteSchema>;

export const notificationPrefsSchema = z
  .object({
    emailNewInquiry: z.boolean(),
    emailUrgent: z.boolean(),
    emailCallbacksDue: z.boolean(),
    consent: z.boolean(),
  })
  .refine((v) => v.consent || !(v.emailNewInquiry || v.emailUrgent || v.emailCallbacksDue), {
    path: ["consent"],
    message: "Für E-Mail-Benachrichtigungen ist Ihre Zustimmung erforderlich.",
  });
export type NotificationPrefsInput = z.infer<typeof notificationPrefsSchema>;

export const retentionSchema = z.object({
  transcriptRetentionDays: z.string().regex(/^\d{1,3}$/).refine((v) => +v >= 1 && +v <= 365, "1–365 Tage"),
  dataRetentionDays: z.string().regex(/^\d{2,4}$/).refine((v) => +v >= 30 && +v <= 3650, "30–3650 Tage"),
});
export type RetentionInput = z.infer<typeof retentionSchema>;

export const accountSchema = z.object({
  fullName: z.string().trim().min(2, "Bitte Namen angeben").max(120),
  phone: phoneSchema,
});
export type AccountInput = z.infer<typeof accountSchema>;

export const changePasswordSchema = z
  .object({ current: z.string().min(1, "Bitte aktuelles Passwort eingeben"), password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwörter stimmen nicht überein" });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
