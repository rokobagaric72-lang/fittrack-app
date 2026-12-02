import type { DateAnchor, TaskView } from '@newhere/domain';
import { CalendarClock, Scale } from 'lucide-react-native';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useLocalized } from '@/hooks/useLocalized';
import { useTheme } from '@/theme/ThemeProvider';
import { Badge, Text } from './ui';

/** Days-left label with text + icon (never colour alone). */
export function useDueLabel() {
  const { t } = useTranslation();
  return (days: number) =>
    days < 0 ? t('task.overdue', { count: -days }) : days === 0 ? t('task.dueToday') : t('task.daysLeft', { count: days });
}

export function DeadlineBadge({ view }: { view: TaskView }) {
  const dueLabel = useDueLabel();
  if (view.daysUntilDue === null || view.urgency === 'none') return null;
  const tone = view.urgency === 'overdue' ? 'error' : view.urgency === 'due_soon' ? 'warning' : 'neutral';
  return <Badge label={dueLabel(view.daysUntilDue)} tone={tone} icon={CalendarClock} />;
}

/** Full deadline explanation: kind (legal vs. recommended), date, basis and what is missing. */
export function DeadlineDetails({ view, onAddDate }: { view: TaskView; onAddDate?: (anchor: DateAnchor) => void }) {
  const { t } = useTranslation();
  const { l, date } = useLocalized();
  const { colors, spacing } = useTheme();
  const dueLabel = useDueLabel();
  const deadline = view.deadline;
  if (!deadline) return null;
  const Icon = deadline.kind === 'legal' ? Scale : CalendarClock;
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Icon size={18} color={colors.primary} />
        <Text variant="bodyStrong">{t(`deadlineKinds.${deadline.kind}`)}</Text>
      </View>
      {deadline.status === 'computed' ? (
        <View style={{ gap: spacing.xs }}>
          <Text variant="bodyStrong">{t('task.dueOn', { date: date(deadline.dueDate, 'long') })}</Text>
          {view.daysUntilDue !== null && view.status !== 'completed' ? <DeadlineBadge view={view} /> : null}
          {view.daysUntilDue !== null && view.urgency === 'none' && view.status !== 'completed' ? (
            <Text tone="secondary">{dueLabel(view.daysUntilDue)}</Text>
          ) : null}
        </View>
      ) : (
        <Text tone="warning" testID="deadline-missing-anchor">
          {t('task.deadlineMissingAnchor', { anchor: t(`onboarding.dates.${deadline.anchor}`) })}
        </Text>
      )}
      <Text variant="caption" tone="secondary">
        {l(deadline.basis)}
      </Text>
      {deadline.status === 'missing_anchor' && onAddDate ? (
        <Text variant="label" tone="primary" accessibilityRole="link" onPress={() => onAddDate(deadline.anchor)}>
          {t('task.addDate')}
        </Text>
      ) : null}
    </View>
  );
}
