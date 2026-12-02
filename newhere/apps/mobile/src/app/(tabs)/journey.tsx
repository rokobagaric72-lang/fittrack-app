import { PHASES, sortByImportance, type TaskView } from '@newhere/domain';
import { router } from 'expo-router';
import { Map as MapIcon, Pencil } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { TaskCard } from '@/components/TaskCard';
import { Banner, Button, Chip, EmptyState, ProgressBar, Screen, Text } from '@/components/ui';
import { useJourney } from '@/hooks/useJourney';
import { useTheme } from '@/theme/ThemeProvider';

type Filter = 'all' | 'open' | 'done';
const isDone = (v: TaskView) => v.status === 'completed' || v.status === 'not_applicable';

export default function JourneyScreen() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const journey = useJourney();
  const [filter, setFilter] = useState<Filter>('open');

  if (!journey) {
    return (
      <Screen testID="journey-screen">
        <Text variant="title" accessibilityRole="header">
          {t('journey.title')}
        </Text>
        <EmptyState
          icon={MapIcon}
          title={t('home.noPlanTitle')}
          body={t('home.noPlanBody')}
          action={{ label: t('home.noPlanCta'), onPress: () => router.push('/onboarding') }}
        />
      </Screen>
    );
  }

  const visible = journey.views.filter((v) => (filter === 'all' ? true : filter === 'open' ? !isDone(v) : isDone(v)));

  return (
    <Screen testID="journey-screen">
      <View style={{ gap: spacing.xs }}>
        <Text variant="title" accessibilityRole="header">
          {t('journey.title')}
        </Text>
        <Text tone="secondary">{t('journey.subtitle')}</Text>
      </View>
      <ProgressBar
        value={journey.progress.percent}
        label={t('home.progressSummary', { completed: journey.progress.completed, total: journey.progress.total })}
      />
      <Text variant="caption" tone="secondary" testID="journey-progress-text">
        {t('home.progressSummary', { completed: journey.progress.completed, total: journey.progress.total })}
      </Text>
      <View style={{ flexDirection: 'row', gap: spacing.sm }} accessibilityRole="tablist">
        {(['open', 'all', 'done'] as const).map((f) => (
          <Chip
            key={f}
            label={t(`journey.filter${f[0]!.toUpperCase()}${f.slice(1)}`)}
            selected={filter === f}
            onPress={() => setFilter(f)}
            testID={`journey-filter-${f}`}
          />
        ))}
      </View>
      <Banner tone="warning" text={t('journey.unreviewedNotice')} />

      {visible.length === 0 ? <Text tone="secondary">{t('journey.emptyFilter')}</Text> : null}
      {PHASES.map((phase) => {
        const tasks = sortByImportance(visible.filter((v) => v.phase === phase));
        if (tasks.length === 0) return null;
        const stats = journey.progress.byPhase[phase];
        return (
          <View key={phase} style={{ gap: spacing.sm }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Text variant="heading" accessibilityRole="header">
                {t(`phases.${phase}`)}
              </Text>
              <Text variant="caption" tone="secondary">
                {t('journey.phaseProgress', { completed: stats.completed, total: stats.total })}
              </Text>
            </View>
            {tasks.map((view) => (
              <TaskCard key={view.templateId} view={view} />
            ))}
          </View>
        );
      })}
      <Button
        label={t('journey.editAnswers')}
        icon={Pencil}
        variant="secondary"
        onPress={() => router.push('/onboarding?step=situation')}
        testID="journey-edit-answers"
      />
    </Screen>
  );
}
