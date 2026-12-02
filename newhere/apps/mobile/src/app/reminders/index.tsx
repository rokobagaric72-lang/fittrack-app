import { getTaskTemplate } from '@newhere/domain';
import { router } from 'expo-router';
import { BellOff, BellPlus, CalendarPlus, Trash2 } from 'lucide-react-native';
import { exportToCalendar } from '@/lib/calendar';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Badge, Button, Card, EmptyState, Screen, Text, useToast } from '@/components/ui';
import { useLocalized } from '@/hooks/useLocalized';
import { cancelReminderNotifications, notificationsSupported } from '@/lib/notifications';
import { useAppStore } from '@/store/appStore';
import { useTheme } from '@/theme/ThemeProvider';

export default function Reminders() {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const { l, date } = useLocalized();
  const toast = useToast();
  const reminders = useAppStore((s) => s.reminders);
  const removeReminder = useAppStore((s) => s.removeReminder);

  return (
    <Screen
      edges={[]}
      testID="reminders-screen"
      footer={
        <>
          <Button label={t('reminders.add')} icon={BellPlus} onPress={() => router.push('/reminders/new')} testID="reminders-add" />
          {reminders.length > 0 ? (
            <Button
              label={t('reminders.exportAll')}
              icon={CalendarPlus}
              variant="secondary"
              testID="reminders-export"
              onPress={async () => {
                const ok = await exportToCalendar(
                  reminders.map((r) => ({ uid: `${r.id}@newhere`, title: r.title, date: r.dueDate, alarmsDaysBefore: r.daysBefore })),
                ).catch(() => false);
                toast(ok ? t('calendar.exported') : t('calendar.unavailable'));
              }}
            />
          ) : null}
        </>
      }
    >
      {reminders.length === 0 ? <EmptyState icon={BellOff} title={t('reminders.empty')} /> : null}
      {reminders.map((r) => {
        const task = r.taskId ? getTaskTemplate(r.taskId) : undefined;
        return (
          <Card key={r.id} style={{ gap: spacing.xs }} testID={`reminder-${r.id}`}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
              <View style={{ flex: 1, gap: spacing.xs }}>
                <Text variant="bodyStrong">{r.title}</Text>
                <Text tone="secondary">{date(r.dueDate, 'long')}</Text>
                {task ? (
                  <Text variant="caption" tone="secondary">
                    {t('reminders.forTask', { task: l(task.title) })}
                  </Text>
                ) : null}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('common.delete')}: ${r.title}`}
                hitSlop={12}
                style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
                onPress={async () => {
                  await cancelReminderNotifications(r.notificationIds);
                  removeReminder(r.id);
                  toast(t('reminders.deleted'));
                }}
              >
                <Trash2 size={20} color={colors.errorText} />
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
              <Badge label={t(`deadlineKinds.${r.kind}`)} />
              {notificationsSupported ? (
                <Badge
                  label={t('reminders.scheduled', { count: r.notificationIds.length })}
                  tone={r.notificationIds.length ? 'success' : 'neutral'}
                />
              ) : null}
            </View>
          </Card>
        );
      })}
      {!notificationsSupported ? (
        <Text variant="caption" tone="secondary">
          {t('reminders.notificationsUnavailable')}
        </Text>
      ) : null}
    </Screen>
  );
}
