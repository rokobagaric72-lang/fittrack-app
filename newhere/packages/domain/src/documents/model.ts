import { compareIsoDates, diffDays } from '../dates';
import type { IsoDate } from '../types';

/**
 * Personal document *metadata* (no files, no numbers): type, optional label and expiry date.
 * Used to remind users before passports, visas or residence permits expire.
 */
export const DOCUMENT_TYPES = [
  'passport',
  'visa',
  'residence_permit',
  'id_card',
  'health_insurance_card',
  'driving_licence',
  'student_id',
  'other',
] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export interface PersonalDocument {
  id: string;
  type: DocumentType;
  /** Optional user label, e.g. "Passport (Syria)". Never store document numbers. */
  label?: string;
  expiryDate?: IsoDate;
  /** Reminder created automatically for the expiry date. */
  reminderId?: string;
  createdAt: string;
  updatedAt: string;
}

export type ExpiryStatus = 'expired' | 'expiring_soon' | 'valid' | 'no_expiry';

/** Days before expiry that count as "expiring soon" – residence documents need more lead time. */
export const EXPIRY_WARNING_DAYS: Record<DocumentType, number> = {
  passport: 180,
  visa: 90,
  residence_permit: 90,
  id_card: 90,
  health_insurance_card: 30,
  driving_licence: 60,
  student_id: 30,
  other: 30,
};

/** Default reminder offsets (days before expiry) per document type. */
export const DEFAULT_EXPIRY_REMINDERS: Record<DocumentType, number[]> = {
  passport: [180, 90, 30],
  visa: [84, 56, 28, 7],
  residence_permit: [84, 56, 28, 7],
  id_card: [90, 30],
  health_insurance_card: [30, 7],
  driving_licence: [60, 14],
  student_id: [30, 7],
  other: [30, 7],
};

/** Documents whose expiry date also anchors the residence-permit deadline in the journey. */
export const PERMIT_DOCUMENT_TYPES: readonly DocumentType[] = ['visa', 'residence_permit'];

export function expiryStatus(doc: Pick<PersonalDocument, 'type' | 'expiryDate'>, today: IsoDate): ExpiryStatus {
  if (!doc.expiryDate) return 'no_expiry';
  if (compareIsoDates(doc.expiryDate, today) < 0) return 'expired';
  return diffDays(today, doc.expiryDate) <= EXPIRY_WARNING_DAYS[doc.type] ? 'expiring_soon' : 'valid';
}

/** The earliest expiry among visa / residence permit documents (used to suggest `permitExpiry`). */
export function earliestPermitExpiry(docs: Pick<PersonalDocument, 'type' | 'expiryDate'>[]): IsoDate | undefined {
  return docs
    .filter((d) => PERMIT_DOCUMENT_TYPES.includes(d.type) && d.expiryDate)
    .map((d) => d.expiryDate as IsoDate)
    .sort()[0];
}
