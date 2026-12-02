import {
  DEFAULT_EXPIRY_REMINDERS,
  DOCUMENT_TYPES,
  localIsoDate,
  PERMIT_DOCUMENT_TYPES,
  type DocumentType,
  type PersonalDocument,
} from '@newhere/domain';
import { personalDocumentSchema } from '@newhere/validation';
import { randomUUID } from 'expo-crypto';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { CalendarCheck, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { DateField } from '@/components/DateField';
import { Banner, Button, Chip, ConfirmDialog, Input, Screen, Text, useToast } from '@/components/ui';
import { cancelReminderNotifications, scheduleReminderNotifications } from '@/lib/notifications';
import { useAppStore, type Reminder } from '@/store/appStore';
import { useTheme } from '@/theme/ThemeProvider';

export default function EditDocument() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const toast = useToast();
  const store = useAppStore();
  const existing = id ? store.documents.find((d) => d.id === id) : undefined;

  const [type, setType] = useState<DocumentType>(existing?.type ?? 'passport');
  const [label, setLabel] = useState(existing?.label ?? '');
  const [expiryDate, setExpiryDate] = useState<string | undefined>(existing?.expiryDate);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const removeLinkedReminder = async (reminderId?: string) => {
    const reminder = reminderId ? useAppStore.getState().reminders.find((r) => r.id === reminderId) : undefined;
    if (reminder) {
      await cancelReminderNotifications(reminder.notificationIds);
      store.removeReminder(reminder.id);
    }
  };

  const save = async () => {
    setError(null);
    const parsed = personalDocumentSchema.safeParse({ type, label: label.trim() || undefined, expiryDate });
    if (!parsed.success) return setError(t(parsed.error.issues[0]?.message ?? 'errors.generic'));
    setSaving(true);
    const now = new Date().toISOString();
    const doc: PersonalDocument = {
      id: existing?.id ?? randomUUID(),
      type: parsed.data.type,
      ...(parsed.data.label ? { label: parsed.data.label } : {}),
      ...(parsed.data.expiryDate ? { expiryDate: parsed.data.expiryDate } : {}),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    await removeLinkedReminder(existing?.reminderId);
    let scheduled = false;
    if (doc.expiryDate && doc.expiryDate >= localIsoDate(new Date())) {
      const reminder: Reminder = {
        id: randomUUID(),
        title: t('documents.reminderTitle', { name: doc.label || t(`documents.type_${doc.type}`) }),
        dueDate: doc.expiryDate,
        daysBefore: DEFAULT_EXPIRY_REMINDERS[doc.type],
        hour: store.reminderHour,
        minute: 0,
        kind: 'authority_notified',
        notificationIds: [],
        createdAt: now,
        updatedAt: now,
      };
      reminder.notificationIds = await scheduleReminderNotifications(reminder, t).catch(() => []);
      store.upsertReminder(reminder);
      doc.reminderId = reminder.id;
      scheduled = true;
    }
    store.upsertDocument(doc);
    setSaving(false);
    toast(scheduled ? t('documents.remindersCreated') : t('documents.saved'));
    router.back();
  };

  const canUseForPermit =
    !!expiryDate && PERMIT_DOCUMENT_TYPES.includes(type) && !!store.profile && store.profile.dates.permitExpiry !== expiryDate;

  return (
    <Screen
      edges={['bottom']}
      testID="document-edit"
      footer={
        <>
          <Button label={t('common.save')} onPress={save} loading={saving} testID="document-save" />
          {existing ? <Button label={t('common.delete')} icon={Trash2} variant="danger" onPress={() => setConfirmDelete(true)} /> : null}
        </>
      }
    >
      <Stack.Screen options={{ title: existing ? t('documents.editTitle') : t('documents.add') }} />
      <Text variant="label">{t('documents.type')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {DOCUMENT_TYPES.map((dt) => (
          <Chip key={dt} label={t(`documents.type_${dt}`)} selected={type === dt} onPress={() => setType(dt)} testID={`doc-type-${dt}`} />
        ))}
      </View>
      <Input
        label={t('documents.label')}
        placeholder={t('documents.labelPlaceholder')}
        value={label}
        onChangeText={setLabel}
        maxLength={60}
        testID="document-label"
      />
      <DateField label={t('documents.expiry')} value={expiryDate} onChange={setExpiryDate} testID="document-expiry" />
      {canUseForPermit ? (
        <Button
          label={t('documents.usePermitExpiry')}
          icon={CalendarCheck}
          variant="secondary"
          onPress={() => {
            store.setProfileDate('permitExpiry', expiryDate!);
            toast(t('documents.permitApplied'));
          }}
          testID="document-use-permit"
        />
      ) : null}
      <Banner text={t('documents.intro')} />
      {error ? <Banner tone="error" text={error} /> : null}
      <ConfirmDialog
        visible={confirmDelete}
        title={t('common.delete')}
        message={existing ? existing.label || t(`documents.type_${existing.type}`) : ''}
        confirmLabel={t('common.delete')}
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          if (!existing) return;
          await removeLinkedReminder(existing.reminderId);
          store.removeDocument(existing.id);
          setConfirmDelete(false);
          toast(t('documents.deleted'));
          router.back();
        }}
      />
    </Screen>
  );
}
