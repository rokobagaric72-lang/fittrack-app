import { z } from "zod";
import { optionalText, phoneSchema } from "./common";

export const faqSchema = z.object({
  question: z.string().trim().min(3, "Frage zu kurz").max(300),
  answer: z.string().trim().min(2, "Antwort zu kurz").max(1000),
});

export const assistantSchema = z.object({
  businessName: z.string().trim().min(2, "Bitte Betriebsnamen angeben").max(120),
  greeting: z.string().trim().min(10, "Begrüßung zu kurz").max(1000),
  aiDisclosure: z
    .string()
    .trim()
    .min(20, "Hinweistext zu kurz")
    .max(1000)
    .refine((v) => /\bKI\b|künstliche intelligenz|KI-/i.test(v), "Der Hinweis muss die Nutzung von KI klar benennen."),
  language: z.enum(["de-DE", "en-US", "tr-TR"]),
  behavior: optionalText(3000),
  emergencyRules: optionalText(3000),
  emergencyKeywords: z.string().max(1000),
  escalationPhone: phoneSchema,
  notifyOnEmergency: z.boolean(),
  recordTranscripts: z.boolean(),
  mode: z.enum(["off", "demo", "live"]),
  faqs: z.array(faqSchema).max(30, "Maximal 30 Einträge"),
});
export type AssistantInput = z.infer<typeof assistantSchema>;

export function parseKeywords(input: string): string[] {
  return [...new Set(input.split(/[,;\n]/).map((k) => k.trim()).filter((k) => k.length >= 3 && k.length <= 60))].slice(0, 40);
}

export const n8nSchema = z.object({
  webhookUrl: z
    .url("Bitte gültige URL angeben")
    .max(500)
    .refine((u) => u.startsWith("https://") || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(u), "Nur HTTPS-URLs (lokal auch http://localhost)."),
  events: z.array(z.enum(["lead.created", "lead.status_changed", "call.received", "callback.created", "appointment.confirmed"])).min(1, "Mindestens ein Ereignis wählen"),
});
export type N8nInput = z.infer<typeof n8nSchema>;
