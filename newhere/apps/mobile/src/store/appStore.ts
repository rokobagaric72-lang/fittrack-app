import {
  transition,
  type DeadlineKind,
  type PersonalDocument,
  type IsoDate,
  type OnboardingProfile,
  type TaskStatus,
  type UserTaskState,
} from '@newhere/domain';
import type { SupportedLocale } from '@newhere/i18n';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { secureStorage } from '@/lib/secureStorage';

export type ThemePreference = 'system' | 'light' | 'dark';
export type SessionMode = 'guest' | 'account';

export interface Reminder {
  id: string;
  title: string;
  taskId?: string;
  dueDate: IsoDate;
  daysBefore: number[];
  hour: number;
  minute: number;
  kind: DeadlineKind;
  /** Locally scheduled notification ids (device-specific, never synced). */
  notificationIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AppState {
  hydrated: boolean;
  locale: SupportedLocale;
  /** True once the user picked a language explicitly (otherwise follow the device). */
  localeChosen: boolean;
  theme: ThemePreference;
  hasSeenIntro: boolean;
  sessionMode: SessionMode | null;
  profile: OnboardingProfile | null;
  profileUpdatedAt: string | null;
  consentPersonalization: boolean;
  taskStates: Record<string, UserTaskState>;
  reminders: Reminder[];
  /** Ticked document indexes per task (document checklist). */
  documentChecks: Record<string, { checked: number[]; updatedAt: string }>;
  documents: PersonalDocument[];
  reminderHour: number;
  lastSyncedAt: string | null;
  syncError: boolean;

  setLocale: (locale: SupportedLocale) => void;
  setTheme: (theme: ThemePreference) => void;
  completeIntro: () => void;
  setSessionMode: (mode: SessionMode | null) => void;
  saveProfile: (profile: OnboardingProfile) => void;
  setConsentPersonalization: (granted: boolean) => void;
  setTaskStatus: (templateId: string, from: TaskStatus, to: TaskStatus) => void;
  upsertReminder: (reminder: Reminder) => void;
  removeReminder: (id: string) => void;
  toggleDocumentCheck: (templateId: string, index: number) => void;
  upsertDocument: (doc: PersonalDocument) => void;
  removeDocument: (id: string) => void;
  setProfileDate: (anchor: 'permitExpiry', date: string) => void;
  setReminderHour: (hour: number) => void;
  applyRemote: (
    data: Partial<
      Pick<
        AppState,
        'profile' | 'profileUpdatedAt' | 'taskStates' | 'reminders' | 'theme' | 'reminderHour' | 'documents' | 'documentChecks'
      >
    >,
  ) => void;
  markSynced: (ok: boolean) => void;
  resetLocalData: () => void;
}

const initialData = {
  locale: 'en' as SupportedLocale,
  localeChosen: false,
  theme: 'system' as ThemePreference,
  hasSeenIntro: false,
  sessionMode: null,
  profile: null,
  profileUpdatedAt: null,
  consentPersonalization: false,
  taskStates: {},
  reminders: [],
  documentChecks: {},
  documents: [],
  reminderHour: 9,
  lastSyncedAt: null,
  syncError: false,
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      ...initialData,
      hydrated: false,

      setLocale: (locale) => set({ locale, localeChosen: true }),
      setTheme: (theme) => set({ theme }),
      completeIntro: () => set({ hasSeenIntro: true }),
      setSessionMode: (sessionMode) => set({ sessionMode }),
      saveProfile: (profile) =>
        set({ profile, locale: profile.locale, profileUpdatedAt: new Date().toISOString(), consentPersonalization: true }),
      setConsentPersonalization: (granted) =>
        // Withdrawing consent removes the personal answers (data minimisation).
        set(
          granted
            ? { consentPersonalization: true }
            : { consentPersonalization: false, profile: null, profileUpdatedAt: new Date().toISOString() },
        ),
      setTaskStatus: (templateId, from, to) =>
        set((state) => ({
          taskStates: { ...state.taskStates, [templateId]: transition(templateId, from, to, new Date()) },
        })),
      upsertReminder: (reminder) =>
        set((state) => ({
          reminders: [...state.reminders.filter((r) => r.id !== reminder.id), reminder].sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
        })),
      removeReminder: (id) => set((state) => ({ reminders: state.reminders.filter((r) => r.id !== id) })),
      toggleDocumentCheck: (templateId, index) =>
        set((state) => {
          const current = state.documentChecks[templateId]?.checked ?? [];
          const checked = current.includes(index) ? current.filter((i) => i !== index) : [...current, index].sort((a, b) => a - b);
          return { documentChecks: { ...state.documentChecks, [templateId]: { checked, updatedAt: new Date().toISOString() } } };
        }),
      upsertDocument: (doc) =>
        set((state) => ({
          documents: [...state.documents.filter((d) => d.id !== doc.id), doc].sort((a, b) =>
            (a.expiryDate ?? '9999').localeCompare(b.expiryDate ?? '9999'),
          ),
        })),
      removeDocument: (id) => set((state) => ({ documents: state.documents.filter((d) => d.id !== id) })),
      setProfileDate: (anchor, date) =>
        set((state) =>
          state.profile
            ? {
                profile: { ...state.profile, dates: { ...state.profile.dates, [anchor]: date } },
                profileUpdatedAt: new Date().toISOString(),
              }
            : {},
        ),
      setReminderHour: (reminderHour) => set({ reminderHour }),
      applyRemote: (data) => set(data),
      markSynced: (ok) => set(ok ? { lastSyncedAt: new Date().toISOString(), syncError: false } : { syncError: true }),
      resetLocalData: () =>
        set((state) => ({ ...initialData, locale: state.locale, localeChosen: state.localeChosen, hasSeenIntro: true })),
    }),
    {
      name: 'newhere.state.v1',
      version: 1,
      storage: createJSONStorage(() => secureStorage),
      partialize: ({ hydrated: _h, ...rest }) => {
        // Functions are not serialised by JSON anyway; strip the hydration flag.
        return rest;
      },
      onRehydrateStorage: () => () => {
        useAppStore.setState({ hydrated: true });
      },
    },
  ),
);
