import {
  ENGINE_VERSION,
  localIsoDate,
  mergeTaskStates,
  type DeadlineKind,
  type DocumentType,
  type PersonalDocument,
  type TaskStatus,
  type UserTaskState,
} from '@newhere/domain';
import { onboardingProfileSchema } from '@newhere/validation';
import type { SupabaseClient } from '@supabase/supabase-js';
import { useEffect } from 'react';
import { useAppStore, type AppState, type Reminder } from '@/store/appStore';
import { PRIVACY_POLICY_VERSION, useAuth } from './AuthProvider';
import { supabase } from './supabase';

/**
 * Offline-first sync between the encrypted on-device store and Supabase.
 * - The device is always the primary working copy (works without network).
 * - On sign-in / app start we pull, merge (last-write-wins per task / reminder) and push.
 * - Afterwards every local change is pushed; failures set `syncError` and are retried on the next pull.
 * Only users' own rows are accessible thanks to RLS.
 */
interface ReminderRow {
  id: string;
  task_template_id: string | null;
  title: string;
  due_date: string;
  days_before: number[];
  hour: number;
  minute: number;
  deadline_kind: DeadlineKind;
  updated_at: string;
}

const toRow = (r: Reminder, userId: string) => ({
  id: r.id,
  user_id: userId,
  task_template_id: r.taskId ?? null,
  title: r.title,
  due_date: r.dueDate,
  days_before: r.daysBefore,
  hour: r.hour,
  minute: r.minute,
  deadline_kind: r.kind,
});

const fromRow = (row: ReminderRow, existing?: Reminder): Reminder => ({
  id: row.id,
  title: row.title,
  ...(row.task_template_id ? { taskId: row.task_template_id } : {}),
  dueDate: row.due_date,
  daysBefore: row.days_before,
  hour: row.hour,
  minute: row.minute,
  kind: row.deadline_kind,
  notificationIds: existing?.notificationIds ?? [],
  createdAt: existing?.createdAt ?? row.updated_at,
  updatedAt: row.updated_at,
});

let applyingRemote = false;

interface DocumentRow {
  id: string;
  type: DocumentType;
  label: string | null;
  expiry_date: string | null;
  reminder_id: string | null;
  created_at: string;
  updated_at: string;
}

const docToRow = (d: PersonalDocument, userId: string) => ({
  id: d.id,
  user_id: userId,
  type: d.type,
  label: d.label ?? null,
  expiry_date: d.expiryDate ?? null,
  reminder_id: d.reminderId ?? null,
});

const docFromRow = (r: DocumentRow): PersonalDocument => ({
  id: r.id,
  type: r.type,
  ...(r.label ? { label: r.label } : {}),
  ...(r.expiry_date ? { expiryDate: r.expiry_date } : {}),
  ...(r.reminder_id ? { reminderId: r.reminder_id } : {}),
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

/** Last-write-wins merge by id for entities with an updatedAt timestamp. */
function mergeById<T extends { id: string; updatedAt: string }>(local: T[], remote: T[]): { merged: T[]; toPush: T[] } {
  const map = new Map(remote.map((r) => [r.id, r]));
  const toPush: T[] = [];
  for (const l of local) {
    const r = map.get(l.id);
    if (!r || Date.parse(l.updatedAt) > Date.parse(r.updatedAt)) {
      map.set(l.id, l);
      toPush.push(l);
    }
  }
  return { merged: [...map.values()], toPush };
}

async function pushDocuments(client: SupabaseClient, userId: string, docs: PersonalDocument[]) {
  if (docs.length === 0) return;
  const { error } = await client.from('personal_documents').upsert(docs.map((d) => docToRow(d, userId)));
  if (error) throw error;
}

async function pushChecks(client: SupabaseClient, userId: string, checks: [string, { checked: number[]; updatedAt: string }][]) {
  if (checks.length === 0) return;
  const { error } = await client
    .from('task_document_checks')
    .upsert(checks.map(([templateId, c]) => ({ user_id: userId, template_id: templateId, checked: c.checked, updated_at: c.updatedAt })));
  if (error) throw error;
}

/**
 * Scheduled notifications are device-local. After a sync (e.g. on a new phone) reminders that
 * arrived from the server have no notifications yet – schedule them here.
 */
async function scheduleMissingNotifications() {
  const { reminders, upsertReminder } = useAppStore.getState();
  const today = localIsoDate(new Date());
  const missing = reminders.filter((r) => r.notificationIds.length === 0 && r.dueDate >= today);
  if (missing.length === 0) return;
  const { scheduleReminderNotifications } = await import('./notifications');
  const { i18n } = await import('./i18n');
  for (const r of missing) {
    const ids = await scheduleReminderNotifications(r, i18n.t).catch(() => []);
    if (ids.length) {
      applyingRemote = true; // device-local field, nothing to push
      try {
        upsertReminder({ ...r, notificationIds: ids });
      } finally {
        applyingRemote = false;
      }
    }
  }
}

async function pushProfile(client: SupabaseClient, userId: string, state: AppState) {
  if (state.profile) {
    const { error } = await client
      .from('onboarding_answers')
      .upsert({ user_id: userId, answers: state.profile, engine_version: ENGINE_VERSION });
    if (error) throw error;
    await client.from('profiles').update({ locale: state.locale }).eq('id', userId);
  } else {
    const { error } = await client.from('onboarding_answers').delete().eq('user_id', userId);
    if (error) throw error;
  }
  await client.from('user_consents').insert({
    user_id: userId,
    consent_type: 'personalization',
    granted: state.consentPersonalization,
    policy_version: PRIVACY_POLICY_VERSION,
  });
}

async function pushTasks(client: SupabaseClient, userId: string, states: UserTaskState[]) {
  if (states.length === 0) return;
  const { error } = await client
    .from('user_tasks')
    .upsert(
      states.map((s) => ({ user_id: userId, template_id: s.templateId, status: s.status, note: s.note ?? null, updated_at: s.updatedAt })),
    );
  if (error) throw error;
}

async function pushReminders(client: SupabaseClient, userId: string, reminders: Reminder[]) {
  if (reminders.length === 0) return;
  const { error } = await client.from('reminders').upsert(reminders.map((r) => toRow(r, userId)));
  if (error) throw error;
}

export async function pullAndMerge(client: SupabaseClient, userId: string): Promise<void> {
  const [answers, tasks, reminders, prefs, consents, docs, checks] = await Promise.all([
    client.from('onboarding_answers').select('answers, updated_at').eq('user_id', userId).maybeSingle(),
    client.from('user_tasks').select('template_id, status, note, updated_at'),
    client.from('reminders').select('id, task_template_id, title, due_date, days_before, hour, minute, deadline_kind, updated_at'),
    client.from('user_preferences').select('theme, reminder_hour').eq('user_id', userId).maybeSingle(),
    client.from('user_consents').select('consent_type').eq('consent_type', 'terms_privacy').limit(1),
    client.from('personal_documents').select('id, type, label, expiry_date, reminder_id, created_at, updated_at'),
    client.from('task_document_checks').select('template_id, checked, updated_at'),
  ]);
  for (const r of [answers, tasks, reminders, prefs, consents, docs, checks]) if (r.error) throw r.error;

  const state = useAppStore.getState();

  // Record the privacy consent given at sign-up (stored in auth metadata until the first sign-in).
  if ((consents.data ?? []).length === 0) {
    await client
      .from('user_consents')
      .insert({ user_id: userId, consent_type: 'terms_privacy', granted: true, policy_version: PRIVACY_POLICY_VERSION });
  }

  // Profile: newer side wins.
  let profile = state.profile;
  let profileUpdatedAt = state.profileUpdatedAt;
  let profileNeedsPush = false;
  const remoteAnswers = answers.data as { answers: unknown; updated_at: string } | null;
  if (remoteAnswers) {
    const parsed = onboardingProfileSchema.safeParse(remoteAnswers.answers);
    const remoteNewer = !state.profileUpdatedAt || Date.parse(remoteAnswers.updated_at) >= Date.parse(state.profileUpdatedAt);
    if (parsed.success && remoteNewer) {
      profile = parsed.data;
      profileUpdatedAt = remoteAnswers.updated_at;
    } else if (!remoteNewer) {
      profileNeedsPush = true;
    }
  } else if (state.profile) {
    profileNeedsPush = true;
  }

  // Tasks: last-write-wins per task.
  const remoteTasks = Object.fromEntries(
    ((tasks.data ?? []) as { template_id: string; status: TaskStatus; note: string | null; updated_at: string }[]).map((r) => [
      r.template_id,
      { templateId: r.template_id, status: r.status, updatedAt: r.updated_at, ...(r.note ? { note: r.note } : {}) },
    ]),
  );
  const { merged, toPush } = mergeTaskStates(state.taskStates, remoteTasks);

  // Reminders: union by id, newer wins.
  const localById = new Map(state.reminders.map((r) => [r.id, r]));
  const mergedReminders = new Map(localById);
  const remindersToPush: Reminder[] = [];
  for (const row of (reminders.data ?? []) as ReminderRow[]) {
    const local = localById.get(row.id);
    if (!local || Date.parse(row.updated_at) >= Date.parse(local.updatedAt)) mergedReminders.set(row.id, fromRow(row, local));
  }
  const remoteIds = new Set(((reminders.data ?? []) as ReminderRow[]).map((r) => r.id));
  for (const local of state.reminders) {
    const remote = ((reminders.data ?? []) as ReminderRow[]).find((r) => r.id === local.id);
    if (!remoteIds.has(local.id) || (remote && Date.parse(local.updatedAt) > Date.parse(remote.updated_at))) remindersToPush.push(local);
  }

  const docMerge = mergeById(state.documents, ((docs.data ?? []) as DocumentRow[]).map(docFromRow));
  const mergedChecks = { ...state.documentChecks };
  const checksToPush: [string, { checked: number[]; updatedAt: string }][] = [];
  const remoteChecks = new Map(
    ((checks.data ?? []) as { template_id: string; checked: number[]; updated_at: string }[]).map((c) => [c.template_id, c]),
  );
  for (const [id, c] of remoteChecks) {
    const local = mergedChecks[id];
    if (!local || Date.parse(c.updated_at) >= Date.parse(local.updatedAt))
      mergedChecks[id] = { checked: c.checked, updatedAt: c.updated_at };
  }
  for (const [id, local] of Object.entries(state.documentChecks)) {
    const remote = remoteChecks.get(id);
    if (!remote || Date.parse(local.updatedAt) > Date.parse(remote.updated_at)) checksToPush.push([id, local]);
  }

  applyingRemote = true;
  try {
    const prefRow = prefs.data as { theme: AppState['theme']; reminder_hour: number } | null;
    state.applyRemote({
      profile,
      profileUpdatedAt,
      taskStates: merged,
      reminders: [...mergedReminders.values()].sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
      documents: docMerge.merged,
      documentChecks: mergedChecks,
      ...(prefRow ? { theme: prefRow.theme, reminderHour: prefRow.reminder_hour } : {}),
    });
    if (profile && !state.consentPersonalization) useAppStore.setState({ consentPersonalization: true });
  } finally {
    applyingRemote = false;
  }

  const next = useAppStore.getState();
  if (profileNeedsPush) await pushProfile(client, userId, next);
  await pushTasks(client, userId, toPush);
  await pushReminders(client, userId, remindersToPush);
  await pushDocuments(client, userId, docMerge.toPush);
  await pushChecks(client, userId, checksToPush);
  await scheduleMissingNotifications();
}

/** Mount once (root layout). Pulls on sign-in and pushes subsequent local changes. */
export function useSupabaseSync() {
  const { session } = useAuth();
  const userId = session?.user.id;

  useEffect(() => {
    const client = supabase;
    if (!client || !userId) return;
    let cancelled = false;
    const markSynced = useAppStore.getState().markSynced;

    pullAndMerge(client, userId)
      .then(() => !cancelled && markSynced(true))
      .catch(() => !cancelled && markSynced(false));

    const unsubscribe = useAppStore.subscribe((state, prev) => {
      if (applyingRemote) return;
      const jobs: Promise<unknown>[] = [];
      if (state.profile !== prev.profile || state.consentPersonalization !== prev.consentPersonalization)
        jobs.push(pushProfile(client, userId, state));
      const changedTasks = Object.values(state.taskStates).filter((s) => prev.taskStates[s.templateId] !== s);
      if (changedTasks.length) jobs.push(pushTasks(client, userId, changedTasks));
      const changedReminders = state.reminders.filter((r) => !prev.reminders.some((p) => p.id === r.id && p.updatedAt === r.updatedAt));
      if (changedReminders.length) jobs.push(pushReminders(client, userId, changedReminders));
      const changedDocs = state.documents.filter((d) => !prev.documents.some((p) => p.id === d.id && p.updatedAt === d.updatedAt));
      if (changedDocs.length) jobs.push(pushDocuments(client, userId, changedDocs));
      const removedDocs = prev.documents.filter((p) => !state.documents.some((d) => d.id === p.id)).map((d) => d.id);
      if (removedDocs.length)
        jobs.push(
          Promise.resolve(client.from('personal_documents').delete().in('id', removedDocs)).then((r) => {
            if (r.error) throw r.error;
          }),
        );
      const changedChecks = Object.entries(state.documentChecks).filter(([id, c]) => prev.documentChecks[id] !== c);
      if (changedChecks.length) jobs.push(pushChecks(client, userId, changedChecks));
      const removed = prev.reminders.filter((p) => !state.reminders.some((r) => r.id === p.id)).map((r) => r.id);
      if (removed.length)
        jobs.push(
          Promise.resolve(client.from('reminders').delete().in('id', removed)).then((r) => {
            if (r.error) throw r.error;
          }),
        );
      if (state.theme !== prev.theme || state.reminderHour !== prev.reminderHour) {
        jobs.push(
          Promise.resolve(
            client.from('user_preferences').update({ theme: state.theme, reminder_hour: state.reminderHour }).eq('user_id', userId),
          ),
        );
      }
      if (jobs.length) {
        Promise.all(jobs)
          .then(() => useAppStore.getState().markSynced(true))
          .catch(() => useAppStore.getState().markSynced(false));
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [userId]);
}
