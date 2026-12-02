import { getTaskTemplate, type TaskView } from '@newhere/domain';
import { router } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useLocalized } from '@/hooks/useLocalized';
import { useTheme } from '@/theme/ThemeProvider';
import { DeadlineBadge } from './DeadlineInfo';
import { Badge, PressableCard, StatusPill, Text } from './ui';

export function TaskCard({ view, testID }: { view: TaskView; testID?: string }) {
  const { t } = useTranslation();
  const { l, lg } = useLocalized();
  const { colors, spacing } = useTheme();
  const template = getTaskTemplate(view.templateId);
  if (!template) return null;
  const title = lg(template.title, template.germanTerm);
  const blocker = view.blockedBy[0] ? getTaskTemplate(view.blockedBy[0]) : undefined;
  const done = view.status === 'completed' || view.status === 'not_applicable';

  return (
    <PressableCard
      testID={testID ?? `task-${view.templateId}`}
      accessibilityLabel={`${title}. ${t(`status.${view.status}`)}`}
      onPress={() => router.push(`/task/${view.templateId}`)}
      style={{ gap: spacing.sm, opacity: done ? 0.75 : 1 }}
    >
      <Text variant="bodyStrong" style={done ? { textDecorationLine: view.status === 'completed' ? 'line-through' : 'none' } : undefined}>
        {title}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
        <StatusPill status={view.status} />
        {!done && (template.priority === 'critical' || template.priority === 'high') ? (
          <Badge label={t(`priority.${template.priority}`)} tone="info" />
        ) : null}
        {!done ? <DeadlineBadge view={view} /> : null}
      </View>
      {blocker && !done ? (
        <View style={{ flexDirection: 'row', gap: spacing.xs, alignItems: 'center' }}>
          <Lock size={14} color={colors.textSecondary} />
          <Text variant="caption" tone="secondary" style={{ flex: 1 }}>
            {t('journey.blocked', { task: l(blocker.title) })}
          </Text>
        </View>
      ) : null}
    </PressableCard>
  );
}
