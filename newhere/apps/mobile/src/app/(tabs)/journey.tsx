import { onArea, palette } from '@newhere/config';
import { PHASES, sortByImportance, type TaskView } from '@newhere/domain';
import { router } from 'expo-router';
import { Check, HelpCircle, List, Map as MapIcon, Pencil, Trophy } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { AreaSpot, RouteLine } from '@/components/illustrations';
import { PHASE_VISUAL } from '@/components/illustrations/visuals';
import { TaskCard } from '@/components/TaskCard';
import { Banner, Button, Card, Chip, EmptyState, ProgressBar, Screen, Text } from '@/components/ui';
import { useJourney } from '@/hooks/useJourney';
import { useTheme } from '@/theme/ThemeProvider';

type Filter = 'all' | 'open' | 'done';
type ViewMode = 'map' | 'list';
const isDone = (v: TaskView) => v.status === 'completed' || v.status === 'not_applicable';

/** Pulsing ring for the current step (static with reduced motion). */
function CurrentNode() {
  const reduce = useReducedMotion();
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (!reduce) pulse.value = withRepeat(withSequence(withTiming(1.25, { duration: 900 }), withTiming(1, { duration: 900 })), -1);
  }, [reduce, pulse]);
  const ring = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }], opacity: 2 - pulse.value - 0.5 }));
  return (
    <View style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={[{ position: 'absolute', width: 34, height: 34, borderRadius: 17, backgroundColor: palette.electricLime }, ring]}
      />
      <View
        style={{
          width: 26,
          height: 26,
          borderRadius: 13,
          backgroundColor: palette.midnight,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: palette.electricLime }} />
      </View>
    </View>
  );
}

function Node({ view, current }: { view: TaskView; current: boolean }) {
  const { colors } = useTheme();
  if (current) return <CurrentNode />;
  if (view.status === 'completed')
    return (
      <View
        style={{
          width: 28,
          height: 28,
          borderRadius: 14,
          backgroundColor: palette.electricLime,
          borderWidth: 2,
          borderColor: palette.midnight,
          alignItems: 'center',
          justifyContent: 'center',
          margin: 3,
        }}
      >
        <Check size={16} color={palette.midnight} strokeWidth={3.5} />
      </View>
    );
  if (view.status === 'needs_verification')
    return (
      <View
        style={{
          width: 28,
          height: 28,
          borderRadius: 14,
          backgroundColor: palette.sunnyYellow,
          alignItems: 'center',
          justifyContent: 'center',
          margin: 3,
        }}
      >
        <HelpCircle size={16} color={palette.midnight} />
      </View>
    );
  return (
    <View
      style={{
        width: 22,
        height: 22,
        borderRadius: 11,
        borderWidth: 2.5,
        borderColor: colors.textSecondary,
        backgroundColor: colors.background,
        margin: 6,
      }}
    />
  );
}

export default function JourneyScreen() {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const reduce = useReducedMotion();
  const journey = useJourney();
  const [filter, setFilter] = useState<Filter>('all');
  const [mode, setMode] = useState<ViewMode>('map');

  if (!journey) {
    return (
      <Screen testID="journey-screen">
        <Text variant="display" accessibilityRole="header">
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
  const currentId = journey.next?.templateId;
  const summary = t('home.progressSummary', { completed: journey.progress.completed, total: journey.progress.total });

  return (
    <Screen testID="journey-screen">
      <View style={{ gap: spacing.xs }}>
        <Text variant="display" accessibilityRole="header">
          {t('journey.title')}
        </Text>
        <Text tone="secondary" style={{ fontSize: 17 }}>
          {t('journey.subtitle')}
        </Text>
      </View>

      <Card tone="journey" size="lg" style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text variant="number" tone="onArea" style={{ fontSize: 36, lineHeight: 40 }}>
            {journey.progress.percent}%
          </Text>
          <RouteLine
            width={120}
            height={44}
            total={5}
            done={
              PHASES.filter(
                (p) => journey.progress.byPhase[p].total > 0 && journey.progress.byPhase[p].completed === journey.progress.byPhase[p].total,
              ).length
            }
          />
        </View>
        <ProgressBar value={journey.progress.percent} tone="onArea" label={summary} />
        <Text variant="label" tone="onArea" testID="journey-progress-text">
          {summary}
        </Text>
      </Card>

      <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
        <View
          style={{ flexDirection: 'row', backgroundColor: colors.surfaceMuted, borderRadius: radius.pill, padding: 4 }}
          accessibilityRole="tablist"
        >
          {(['map', 'list'] as const).map((m) => {
            const Icon = m === 'map' ? MapIcon : List;
            const active = mode === m;
            return (
              <Button
                key={m}
                label={t(m === 'map' ? 'journey.viewMap' : 'journey.viewList')}
                icon={Icon}
                compact
                fullWidth={false}
                variant={active ? 'primary' : 'ghost'}
                accessibilityState={{ selected: active }}
                onPress={() => setMode(m)}
                testID={`journey-view-${m}`}
              />
            );
          })}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.sm }} accessibilityRole="tablist">
        {(['all', 'open', 'done'] as const).map((f) => (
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

      {PHASES.map((phase, phaseIndex) => {
        const tasks = visible.filter((v) => v.phase === phase);
        if (tasks.length === 0) return null;
        const ordered =
          mode === 'map' ? [...tasks.filter(isDone), ...sortByImportance(tasks.filter((v) => !isDone(v)))] : sortByImportance(tasks);
        const stats = journey.progress.byPhase[phase];
        const complete = stats.total > 0 && stats.completed === stats.total;
        const visual = PHASE_VISUAL[phase];
        return (
          <Animated.View
            key={phase}
            entering={reduce ? undefined : FadeInDown.delay(phaseIndex * 70).duration(360)}
            style={{ gap: spacing.md }}
          >
            <Card tone={visual.area} size="lg" style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <AreaSpot area={visual.area} icon={complete ? Trophy : visual.icon} size={64} variant={(phaseIndex % 2) as 0 | 1} onColor />
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="caption" tone="onAreaSecondary">
                  {phaseIndex + 1} / {PHASES.length}
                </Text>
                <Text variant="heading" tone="onArea" accessibilityRole="header">
                  {t(`phases.${phase}`)}
                </Text>
                <Text variant="label" tone="onArea">
                  {complete
                    ? `${t('journey.phaseDone')} · ${t(`milestones.${phase}`)}`
                    : t('milestones.locked', { completed: stats.completed, total: stats.total })}
                </Text>
              </View>
            </Card>

            {mode === 'list'
              ? ordered.map((view) => <TaskCard key={view.templateId} view={view} />)
              : ordered.map((view, i) => (
                  <View key={view.templateId} style={{ flexDirection: 'row', gap: spacing.sm }}>
                    <View style={{ width: 34, alignItems: 'center' }}>
                      <View
                        style={{
                          width: 0,
                          height: 12,
                          borderLeftWidth: 2.5,
                          borderStyle: 'dashed',
                          borderColor: i === 0 ? 'transparent' : colors.textSecondary,
                        }}
                      />
                      <Node view={view} current={view.templateId === currentId} />
                      <View
                        style={{
                          flex: 1,
                          width: 0,
                          borderLeftWidth: 2.5,
                          borderStyle: 'dashed',
                          borderColor:
                            i === ordered.length - 1 ? 'transparent' : view.status === 'completed' ? onArea : colors.textSecondary,
                        }}
                      />
                    </View>
                    <View style={{ flex: 1, paddingBottom: spacing.sm, gap: 4 }}>
                      {view.templateId === currentId ? (
                        <Text variant="label" style={{ color: colors.text, fontFamily: 'Inter_700Bold' }}>
                          {t('journey.current')}
                        </Text>
                      ) : null}
                      <TaskCard view={view} highlight={view.templateId === currentId} />
                    </View>
                  </View>
                ))}
          </Animated.View>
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
