import { getTaskTemplate } from '@newhere/domain';
import { router } from 'expo-router';
import {
  BellPlus,
  BookOpen,
  FileText,
  Landmark,
  MapPin,
  MessageCircle,
  PhoneCall,
  ScanLine,
  Sparkles,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { DeadlineBadge } from '@/components/DeadlineInfo';
import { Badge, Banner, Button, Card, PressableCard, ProgressBar, Screen, SectionHeader, Text } from '@/components/ui';
import { useArticles } from '@/hooks/useArticles';
import { useJourney } from '@/hooks/useJourney';
import { useLocalized } from '@/hooks/useLocalized';
import { isBackendConfigured } from '@/lib/env';
import { useAppStore } from '@/store/appStore';
import { useTheme } from '@/theme/ThemeProvider';

function greetingKey(hour: number) {
  if (hour < 12) return 'home.goodMorning';
  if (hour < 18) return 'home.goodAfternoon';
  return 'home.goodEvening';
}

interface QuickAction {
  key: string;
  icon: LucideIcon;
  onPress?: () => void;
}

export default function Home() {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const { l, lg } = useLocalized();
  const journey = useJourney();
  const profile = useAppStore((s) => s.profile);
  const syncError = useAppStore((s) => s.syncError);
  const sessionMode = useAppStore((s) => s.sessionMode);
  const { articles } = useArticles();

  const nextTemplate = journey?.next ? getTaskTemplate(journey.next.templateId) : undefined;
  const discover = articles
    .filter((a) => a.kind === 'article' && (a.audiences.length === 0 || (profile && a.audiences.includes(profile.purpose))))
    .sort((a, b) => b.audiences.length - a.audiences.length)
    .slice(0, 3);

  const actions: QuickAction[] = [
    { key: 'qaFindAuthority', icon: Landmark, onPress: () => router.push('/explore?section=authorities') },
    { key: 'qaAddReminder', icon: BellPlus, onPress: () => router.push('/reminders/new') },
    { key: 'qaEmergency', icon: PhoneCall, onPress: () => router.push('/emergency') },
    { key: 'qaLibrary', icon: BookOpen, onPress: () => router.push('/explore') },
    { key: 'qaAskAi', icon: MessageCircle },
    { key: 'qaScanLetter', icon: ScanLine },
    { key: 'qaDocuments', icon: FileText },
    { key: 'qaLocalHelp', icon: MapPin },
  ];

  return (
    <Screen testID="home-screen">
      <View style={{ gap: spacing.xs }}>
        <Text variant="title" accessibilityRole="header">
          {t(greetingKey(new Date().getHours()))}
        </Text>
        <Text tone="secondary">{t('home.tagline')}</Text>
      </View>

      {!isBackendConfigured && sessionMode === 'guest' ? <Banner text={t('common.demoMode')} /> : null}
      {syncError ? <Banner tone="warning" text={t('errors.syncFailed')} /> : null}

      {!journey ? (
        <Card tone="brand" style={{ gap: spacing.md }}>
          <Sparkles size={28} color={colors.accent} />
          <Text variant="heading" tone="onBrand">
            {t('home.noPlanTitle')}
          </Text>
          <Text tone="onBrand" style={{ opacity: 0.85 }}>
            {t('home.noPlanBody')}
          </Text>
          <Button label={t('home.noPlanCta')} variant="onBrand" testID="home-start-onboarding" onPress={() => router.push('/onboarding')} />
        </Card>
      ) : (
        <>
          <Card tone="brand" style={{ gap: spacing.md }} testID="home-progress">
            <Text variant="label" tone="onBrand" style={{ opacity: 0.8 }}>
              {t('home.progressTitle')}
            </Text>
            <Text variant="title" tone="onBrand">
              {journey.progress.percent}%
            </Text>
            <ProgressBar
              value={journey.progress.percent}
              tone="onBrand"
              label={t('home.progressSummary', { completed: journey.progress.completed, total: journey.progress.total })}
            />
            <Text tone="onBrand" style={{ opacity: 0.85 }}>
              {t('home.progressSummary', { completed: journey.progress.completed, total: journey.progress.total })}
            </Text>
            <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
              <Badge label={t('home.openTasks', { count: journey.progress.open })} tone="neutral" />
              <Badge label={t('home.deadlinesCount', { count: journey.deadlines.length })} tone="neutral" />
            </View>
          </Card>

          <SectionHeader title={t('home.nextBestAction')} />
          {journey.next && nextTemplate ? (
            <PressableCard testID="home-next-action" onPress={() => router.push(`/task/${nextTemplate.id}`)} style={{ gap: spacing.sm }}>
              <Text variant="heading">{lg(nextTemplate.title, nextTemplate.germanTerm)}</Text>
              <Text tone="secondary" numberOfLines={3}>
                {l(nextTemplate.description)}
              </Text>
              <DeadlineBadge view={journey.next} />
              <Text variant="label" tone="primary">
                {t('home.openTask')} →
              </Text>
            </PressableCard>
          ) : (
            <Card>
              <Text tone="secondary">{t('home.nextBestActionEmpty')}</Text>
            </Card>
          )}

          <SectionHeader title={t('home.upcomingDeadlines')} />
          {journey.deadlines.length === 0 ? (
            <Text tone="secondary">{t('home.noDeadlines')}</Text>
          ) : (
            journey.deadlines.map((view) => {
              const tpl = getTaskTemplate(view.templateId);
              if (!tpl) return null;
              return (
                <PressableCard key={view.templateId} onPress={() => router.push(`/task/${view.templateId}`)} style={{ gap: spacing.xs }}>
                  <Text variant="bodyStrong">{lg(tpl.title, tpl.germanTerm)}</Text>
                  <View style={{ flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' }}>
                    <DeadlineBadge view={view} />
                    {view.deadline ? <Badge label={t(`deadlineKinds.${view.deadline.kind}`)} /> : null}
                  </View>
                </PressableCard>
              );
            })
          )}
        </>
      )}

      <SectionHeader title={t('home.quickActions')} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {actions.map(({ key, icon: Icon, onPress }) => {
          const planned = !onPress;
          return (
            <Pressable
              key={key}
              disabled={planned}
              onPress={onPress}
              accessibilityRole="button"
              accessibilityState={{ disabled: planned }}
              accessibilityLabel={planned ? `${t(`home.${key}`)} – ${t('common.comingLater')}` : t(`home.${key}`)}
              testID={`qa-${key}`}
              style={({ pressed }) => ({
                width: '48%',
                flexGrow: 1,
                minHeight: 88,
                padding: spacing.md,
                gap: spacing.xs,
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: planned ? colors.surfaceMuted : colors.surface,
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <Icon size={22} color={planned ? colors.textSecondary : colors.primary} />
              <Text variant="label" tone={planned ? 'secondary' : 'default'}>
                {t(`home.${key}`)}
              </Text>
              {planned ? <Badge label={t('common.planned')} /> : null}
            </Pressable>
          );
        })}
      </View>

      <SectionHeader title={t('home.discover')} />
      {discover.map((article) => (
        <PressableCard key={article.id} onPress={() => router.push(`/article/${article.id}`)} style={{ gap: spacing.xs }}>
          <Text variant="bodyStrong">{lg(article.title, article.germanTerm)}</Text>
          <Text tone="secondary" variant="caption">
            {l(article.summary)}
          </Text>
        </PressableCard>
      ))}
    </Screen>
  );
}
