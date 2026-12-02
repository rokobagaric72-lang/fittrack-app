import {
  CITIZENSHIP,
  DATE_ANCHORS,
  DEADLINE_KINDS,
  DOCUMENT_TYPES,
  GERMAN_STATES,
  GOALS,
  isValidIsoDate,
  PROGRESS_KEYS,
  PURPOSES,
  SITUATIONS,
  TASK_STATUSES,
  UI_LOCALES,
  type DateAnchor,
  type OnboardingProfile,
  type ProgressKey,
} from '@newhere/domain';
import { z } from 'zod';

/**
 * Validation schemas shared by mobile app, admin app and backend.
 * Error messages are i18n keys (resolved in the UI), never user-facing text.
 */
export const isoDateSchema = z.string().refine(isValidIsoDate, { message: 'errors.invalidDate' });
const triState = z.enum(['yes', 'no', 'unknown']);

const datesShape = Object.fromEntries(DATE_ANCHORS.map((a) => [a, isoDateSchema.optional()])) as Record<
  DateAnchor,
  z.ZodOptional<typeof isoDateSchema>
>;
const progressShape = Object.fromEntries(PROGRESS_KEYS.map((k) => [k, triState.optional()])) as Record<
  ProgressKey,
  z.ZodOptional<typeof triState>
>;

export const onboardingProfileSchema = z
  .object({
    locale: z.enum(UI_LOCALES),
    situation: z.enum(SITUATIONS),
    purpose: z.enum(PURPOSES),
    citizenship: z.enum(CITIZENSHIP),
    hasVisa: triState,
    hasResidencePermit: triState,
    location: z
      .object({
        country: z.literal('DE'),
        state: z.enum(GERMAN_STATES).optional(),
        city: z.string().trim().max(80).optional(),
        postalCode: z
          .string()
          .regex(/^\d{5}$/, { message: 'errors.invalidPostalCode' })
          .optional(),
      })
      .strict(),
    dates: z.object(datesShape).strict(),
    progress: z.object(progressShape).strict(),
    goals: z.array(z.enum(GOALS)).max(GOALS.length),
  })
  .strict();

// Compile-time check: the schema matches the domain type.
type SchemaOutput = z.infer<typeof onboardingProfileSchema>;
const _typeCheck: (p: SchemaOutput) => OnboardingProfile = (p) => p;
void _typeCheck;

export const emailSchema = z.string().trim().toLowerCase().email({ message: 'errors.invalidEmail' }).max(254);
export const passwordSchema = z.string().min(10, { message: 'errors.passwordTooShort' }).max(128);

export const signInSchema = z.object({ email: emailSchema, password: z.string().min(1, { message: 'errors.required' }) });

export const signUpSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    passwordConfirm: z.string(),
    consent: z.literal(true, { message: 'errors.consentRequired' }),
  })
  .refine((v) => v.password === v.passwordConfirm, { message: 'errors.passwordMismatch', path: ['passwordConfirm'] });

export const resetRequestSchema = z.object({ email: emailSchema });

export const newPasswordSchema = z
  .object({ password: passwordSchema, passwordConfirm: z.string() })
  .refine((v) => v.password === v.passwordConfirm, { message: 'errors.passwordMismatch', path: ['passwordConfirm'] });

export const reminderSchema = z.object({
  title: z.string().trim().min(1, { message: 'errors.required' }).max(120),
  dueDate: isoDateSchema,
  daysBefore: z.array(z.number().int().min(0).max(365)).min(1).max(8),
  hour: z.number().int().min(0).max(23),
  minute: z.number().int().min(0).max(59),
  kind: z.enum(DEADLINE_KINDS),
  taskId: z.string().max(80).optional(),
});

export const taskStatusSchema = z.enum(TASK_STATUSES);

export const feedbackSchema = z.object({
  message: z.string().trim().min(3, { message: 'errors.required' }).max(2000),
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type ReminderInput = z.infer<typeof reminderSchema>;
export { z };

export const personalDocumentSchema = z.object({
  type: z.enum(DOCUMENT_TYPES),
  label: z.string().trim().max(60).optional(),
  expiryDate: isoDateSchema.optional(),
});
export type PersonalDocumentInput = z.infer<typeof personalDocumentSchema>;
