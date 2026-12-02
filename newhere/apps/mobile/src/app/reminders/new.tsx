import { DEADLINE_KINDS, getTaskTemplate, isValidIsoDate, localIsoDate, REMINDER_PRESETS, type DeadlineKind } from '@newhere/domain';
import { reminderSchema } from '@newhere/validation';
import { randomUUID } from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { DateField } from '@/components/DateField';
import { Banner, Button, Chip, Input, Screen, Text, useToast } from '@/components/ui';
import { useLocalized } from '@/hooks/useLocalized';
import { notificationsSupported, scheduleReminderNotifications } from '@/lib/notifications';
import { useAppStore, type Reminder } from '@/store/appStore';
import { useTheme } from '@/theme/ThemeProvider';

/** Kinds a user may pick manually. "legal" and "ai_unconfirmed" only come from rules / detection. */
const MANUAL_KINDS: DeadlineKind[] = ['personal', 'authority_notified', 'recommended'];

export default function NewReminder() {
  const params = useLocalSearchParams<{ taskId?: string; date?: string; kind?: string }>();
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const { l } = useLocalized();
  const toast = useToast();
  const reminderHour = useAppStore((s) => s.reminderHour);
  const upsertReminder = useAppStore((s) => s.upsertReminder);

  const task = params.taskId ? getTaskTemplate(params.taskId) : undefined;
  const initialKind = DEADLINE_KINDS.includes(params.kind as DeadlineKind) ? (params.kind as DeadlineKind) : 'personal';
  const [title, setTitle] = useState(task ? l(task.title) : '');
  const [dueDate, setDueDate] = useState<string | undefined>(params.date && isValidIsoDate(params.date) ? params.date : undefined);
  const [daysBefore, setDaysBefore] = useState<number[]>([7, 1]);
  const [custom, setCustom] = useState('');
  const [kind, setKind] = useState<DeadlineKind>(initialKind);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const toggle = (d: number) => setDaysBefore((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort((a, b) => b - a)));
  const kinds = MANUAL_KINDS.includes(initialKind) ? MANUAL_KINDS : [initialKind, ...MANUAL_KINDS];

  const save = async () => {
    setError(null);
    const offsets = [...daysBefore];
    const customDays = Number.parseInt(custom, 10);
    if (custom && Number.isInteger(customDays)) offsets.push(customDays);
    const parsed = reminderSchema.safeParse({
      title,
      dueDate,
      daysBefore: offsets,
      hour: reminderHour,
      minute: 0,
      kind,
      ...(task ? { taskId: task.id } : {}),
    });
    if (!parsed.success) {
      setError(
        t(parsed.error.issues[0]?.path[0] === 'dueDate' ? 'reminders.invalidDate' : (parsed.error.issues[0]?.message ?? 'errors.generic')),
      );
      return;
    }
    if (parsed.data.dueDate < localIsoDate(new Date())) {
      setError(t('reminders.pastDate'));
      return;
    }
    setSaving(true);
    const now = new Date().toISOString();
    const reminder: Reminder = { id: randomUUID(), ...parsed.data, notificationIds: [], createdAt: now, updatedAt: now };
    try {
      reminder.notificationIds = await scheduleReminderNotifications(reminder, t);
    } catch {
      reminder.notificationIds = [];
    }
    upsertReminder(reminder);
    setSaving(false);
    toast(
      notificationsSupported && reminder.notificationIds.length > 0
        ? t('reminders.scheduled', { count: reminder.notificationIds.length })
        : t('reminders.noneScheduled'),
    );
    router.back();
  };

  return (
    <Screen
      edges={['bottom']}
      testID="new-reminder"
      footer={<Button label={t('common.save')} onPress={save} loading={saving} testID="reminder-save" />}
    >
      <Input
        label={t('reminders.what')}
        placeholder={t('reminders.whatPlaceholder')}
        value={title}
        onChangeText={setTitle}
        maxLength={120}
        testID="reminder-title"
      />
      <DateField label={t('reminders.date')} value={dueDate} onChange={setDueDate} testID="reminder-date" />
      <Text variant="label">{t('reminders.when')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {REMINDER_PRESETS.map((d) => (
          <Chip
            key={d}
            label={t('reminders.daysBefore', { count: d })}
            selected={daysBefore.includes(d)}
            onPress={() => toggle(d)}
            testID={`reminder-offset-${d}`}
          />
        ))}
        <Chip label={t('reminders.onTheDay')} selected={daysBefore.includes(0)} onPress={() => toggle(0)} />
      </View>
      <Input
        label={`${t('reminders.custom')} (${t('common.optional')})`}
        value={custom}
        onChangeText={(v) => setCustom(v.replace(/\D/g, '').slice(0, 3))}
        keyboardType="number-pad"
      />
      <Text variant="label">{t('reminders.kind')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {kinds.map((k) => (
          <Chip key={k} label={t(`deadlineKinds.${k}`)} selected={kind === k} onPress={() => setKind(k)} />
        ))}
      </View>
      {!notificationsSupported ? <Banner text={t('reminders.notificationsUnavailable')} /> : null}
      {error ? <Banner tone="error" text={error} /> : null}
    </Screen>
  );
}
