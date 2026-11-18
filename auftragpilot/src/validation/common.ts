import { z } from "zod";

export const optionalText = (max: number, msg = `Maximal ${max} Zeichen`) => z.string().trim().max(max, msg);

export const phoneSchema = z
  .string()
  .trim()
  .max(40, "Telefonnummer zu lang")
  .refine((v) => v === "" || /^[+()\d\s/-]{5,40}$/.test(v), "Ungültige Telefonnummer");

export const optionalEmail = z
  .string()
  .trim()
  .max(254)
  .refine((v) => v === "" || z.email().safeParse(v).success, "Ungültige E-Mail-Adresse");

export const postalCodeSchema = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{4,5}$/.test(v), "PLZ mit 4–5 Ziffern");

export const uuidSchema = z.uuid("Ungültige ID");
export const optionalUuid = z.union([z.uuid(), z.literal("")]);

export const localDateTime = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Bitte Datum und Uhrzeit angeben");

export const optionalDate = z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ungültiges Datum")]);
