import { z } from "zod";
import { TIMEZONES, WORKSPACE_TRADES } from "@/config/labels";
import { phoneSchema } from "./common";

export const passwordSchema = z
  .string()
  .min(10, "Mindestens 10 Zeichen")
  .max(72, "Maximal 72 Zeichen")
  .refine((v) => /[a-zA-Z]/.test(v) && /\d/.test(v), "Bitte Buchstaben und Ziffern kombinieren");

export const loginSchema = z.object({
  email: z.email("Bitte gültige E-Mail-Adresse eingeben").max(254),
  password: z.string().min(1, "Bitte Passwort eingeben").max(72),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Bitte Ihren Namen angeben").max(120),
  email: z.email("Bitte gültige E-Mail-Adresse eingeben").max(254),
  password: passwordSchema,
  acceptTerms: z.literal(true, { error: "Bitte bestätigen Sie die Datenschutzhinweise" }),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const forgotPasswordSchema = z.object({
  email: z.email("Bitte gültige E-Mail-Adresse eingeben").max(254),
});
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "Passwörter stimmen nicht überein", path: ["confirm"] });
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const onboardingSchema = z.object({
  name: z.string().trim().min(2, "Bitte Betriebsnamen angeben").max(120),
  contactName: z.string().trim().min(2, "Bitte Ansprechpartner angeben").max(120),
  email: z.email("Bitte gültige E-Mail-Adresse eingeben").max(254),
  phone: phoneSchema.refine((v) => v !== "", "Bitte Telefonnummer angeben"),
  trade: z.enum(WORKSPACE_TRADES),
  timezone: z.enum(TIMEZONES),
});
export type OnboardingInput = z.infer<typeof onboardingSchema>;
