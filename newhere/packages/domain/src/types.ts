/**
 * Core domain types for NewHere.
 * These types are shared by the mobile app, the admin app and tests.
 * Keep them free of framework imports.
 */

/** Locales with complete, production-ready UI translations. */
export const ACTIVE_LOCALES = ['en', 'de'] as const;
/** Locales the architecture is prepared for (translations not yet available). */
export const PLANNED_LOCALES = ['ar', 'fa', 'tr', 'uk', 'ru', 'fr', 'es', 'hi', 'ur', 'zh', 'pt'] as const;
export type ActiveLocale = (typeof ACTIVE_LOCALES)[number];
export type PlannedLocale = (typeof PLANNED_LOCALES)[number];
export type Locale = ActiveLocale | PlannedLocale;
/** Languages the app UI is available in. ar/uk: UI machine-assisted, content falls back to English. */
export const UI_LOCALES = ['en', 'de', 'ar', 'uk'] as const;
export type UiLocale = (typeof UI_LOCALES)[number];

/** Text available in every active locale; other locales optional. */
export type LocalizedText = Record<ActiveLocale, string> & Partial<Record<PlannedLocale, string>>;

/** ISO calendar date without time zone: YYYY-MM-DD. */
export type IsoDate = string;

export type TriState = 'yes' | 'no' | 'unknown';

export const SITUATIONS = ['planning', 'just_arrived', 'living', 'helping'] as const;
export type Situation = (typeof SITUATIONS)[number];

export const PURPOSES = [
  'study',
  'work',
  'vocational_training',
  'school',
  'family_reunion',
  'self_employed',
  'job_seeking',
  'other',
  'unsure',
] as const;
export type Purpose = (typeof PURPOSES)[number];

export const CITIZENSHIP = ['eu_eea_ch', 'third_country', 'unknown'] as const;
export type Citizenship = (typeof CITIZENSHIP)[number];

export const GOALS = ['bureaucracy', 'housing', 'study', 'work', 'german', 'friends', 'family', 'finances', 'everyday_life'] as const;
export type Goal = (typeof GOALS)[number];

export const GERMAN_STATES = ['BW', 'BY', 'BE', 'BB', 'HB', 'HH', 'HE', 'MV', 'NI', 'NW', 'RP', 'SL', 'SN', 'ST', 'SH', 'TH'] as const;
export type GermanState = (typeof GERMAN_STATES)[number];

export const DATE_ANCHORS = ['plannedEntry', 'actualEntry', 'moveIn', 'studyStart', 'workStart', 'trainingStart', 'permitExpiry'] as const;
export type DateAnchor = (typeof DATE_ANCHORS)[number];

export const PROGRESS_KEYS = [
  'hasHousing',
  'registeredAddress',
  'hasHealthInsurance',
  'hasBankAccount',
  'hasAdmissionOrContract',
  'hasChildren',
] as const;
export type ProgressKey = (typeof PROGRESS_KEYS)[number];

/**
 * Everything the user voluntarily told us during onboarding.
 * Every field is optional or allows "unknown" — we never force answers.
 */
export interface OnboardingProfile {
  locale: UiLocale;
  situation: Situation;
  purpose: Purpose;
  citizenship: Citizenship;
  /** Does the user currently hold a visa for Germany? */
  hasVisa: TriState;
  /** Does the user currently hold a German residence permit (Aufenthaltstitel)? */
  hasResidencePermit: TriState;
  location: {
    country: 'DE';
    state?: GermanState | undefined;
    city?: string | undefined;
    postalCode?: string | undefined;
  };
  dates: Partial<Record<DateAnchor, IsoDate>>;
  progress: Partial<Record<ProgressKey, TriState>>;
  goals: Goal[];
}

export const TASK_STATUSES = [
  'not_started',
  'in_progress',
  'waiting_appointment',
  'waiting_documents',
  'completed',
  'not_applicable',
  'needs_verification',
] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const PHASES = ['before_arrival', 'first_days', 'first_weeks', 'building_life', 'long_term'] as const;
export type Phase = (typeof PHASES)[number];

export const TASK_CATEGORIES = [
  'entry',
  'registration',
  'residence',
  'health',
  'finance',
  'housing',
  'study',
  'work',
  'family',
  'everyday',
  'language',
  'social',
] as const;
export type TaskCategory = (typeof TASK_CATEGORIES)[number];

export type Priority = 'critical' | 'high' | 'medium' | 'low';

/**
 * Kinds of deadlines. Only `legal` deadlines are backed by a cited legal norm.
 * Everything else is explicitly NOT legally binding.
 */
export const DEADLINE_KINDS = ['legal', 'authority_notified', 'recommended', 'personal', 'ai_unconfirmed'] as const;
export type DeadlineKind = (typeof DEADLINE_KINDS)[number];

export const AUTHORITY_IDS = [
  'buergeramt',
  'auslaenderbehoerde',
  'finanzamt',
  'agentur_fuer_arbeit',
  'jobcenter',
  'standesamt',
  'familienkasse',
  'jugendamt',
  'schulamt',
  'anerkennungsstelle',
  'migrationsberatung',
  'university',
  'health_insurer',
  'bank',
  'embassy',
  'beitragsservice',
] as const;
export type AuthorityId = (typeof AUTHORITY_IDS)[number];
