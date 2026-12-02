import { palette } from '@newhere/config';
import { expiryStatus, getTaskTemplate, localIsoDate, PHASES } from '@newhere/domain';
import { router } from 'expo-router';
import { ArrowRight, ArrowUpRight, Bell, BellRing, BookOpen, FileText, Landmark, Mail, PhoneCall, Users } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { DeadlineBadge, useDueLabel } from '@/components/DeadlineInfo';
import { AiOrb, AreaIcon, AreaSpot, GlobeHero, RouteLine } from '@/components/illustrations';
import { ARTICLE_CATEGORY_VISUAL, TASK_CATEGORY_VISUAL } from '@/components/illustrations/visuals';
import { Badge, Banner, Button, Card, PressableCard, PressScale, ProgressBar, Screen, Text } from '@/components/ui';
import { useArticles } from '@/hooks/useArticles';
import { useJourney } from '@/hooks/useJourney';
import { useLocalized } from '@/hooks/useLocalized';
import { useAuth } from '@/lib/AuthProvider';
import { isBackendConfigured } from '@/lib/env';
import { useAppStore } from '@/store/appStore';
import { useTheme } from '@/theme/ThemeProvider';

/** Staggered entrance for bento tiles. */
function Tile({ i, children, style }: { i: number; children: ReactNode; style?: object }) {
  const reduce = useReducedMotion();
  return (
    <Animated.View entering={reduce ? undefined : FadeInDown.delay(60 * i).duration(380)} style={style}>
      {children}
    </Animated.View>
  );
}

export default function Home() {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const { l, lg } = useLocalized();
  const dueLabel = useDueLabel();
  const { email } = useAuth();
  const journey = useJourney();
  const profile = useAppStore((s) => s.profile);
  const syncError = useAppStore((s) => s.syncError);
  const sessionMode = useAppStore((s) => s.sessionMode);
  const { articles } = useArticles();
  const documents = useAppStore((s) => s.documents);
  const expiringDocs = documents.filter((d) => ['expired', 'expiring_soon'].includes(expiryStatus(d, localIsoDate(new Date())))).length;

  const arrived = profile?.situation === 'just_arrived' || profile?.situation === 'living';
  const nextTemplate = journey?.next ? getTaskTemplate(journey.next.templateId) : undefined;
  const nextPhase = journey ? PHASES.find((p) => journey.progress.byPhase[p].total > journey.progress.byPhase[p].completed) : undefined;
  const firstDeadline = journey?.deadlines[0];
  const discover = articles
    .filter((a) => a.audiences.length === 0 || (profile && a.audiences.includes(profile.purpose)))
    .sort((a, b) => b.audiences.length - a.audiences.length)
    .slice(0, 6);
  const initial = (email?.[0] ?? '').toUpperCase();

  return (
    <Screen testID="home-screen">
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <PressScale
          accessibilityRole="button"
          accessibilityLabel={t('home.avatarLabel')}
          onPress={() => router.push('/profile')}
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: palette.digitalLavender,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 2,
            borderColor: colors.text,
          }}
        >
          {initial ? (
            <Text variant="cardTitle" tone="onArea">
              {initial}
            </Text>
          ) : (
            <View
              style={{
                width: 14,
                height: 14,
                borderRadius: 7,
                backgroundColor: palette.electricLime,
                borderWidth: 2,
                borderColor: palette.midnight,
              }}
            />
          )}
        </PressScale>
        <View style={{ flex: 1 }} />
        <PressScale
          accessibilityRole="button"
          accessibilityLabel={t('home.reminders')}
          onPress={() => router.push('/reminders')}
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Bell size={22} color={colors.text} />
        </PressScale>
      </View>

      <Tile i={0} style={{ gap: spacing.xs }}>
        <Text variant="display" accessibilityRole="header">
          {arrived ? t('home.heyArrived') : t('home.heyPlanning')}
        </Text>
        <Text tone="secondary" style={{ fontSize: 17 }}>
          {t('home.tagline')}
        </Text>
      </Tile>

      {!isBackendConfigured && sessionMode === 'guest' ? <Banner text={t('common.demoMode')} /> : null}
      {syncError ? <Banner tone="warning" text={t('errors.syncFailed')} /> : null}

      {!journey ? (
        <Tile i={1}>
          <Card tone="brand" size="hero" style={{ gap: spacing.lg }}>
            <GlobeHero size={170} />
            <Text variant="title" tone="onBrand">
              {t('home.noPlanTitle')}
            </Text>
            <Text tone="onBrandSecondary">{t('home.noPlanBody')}</Text>
            <Button
              label={t('home.noPlanCta')}
              variant="accent"
              iconRight={ArrowRight}
              testID="home-start-onboarding"
              onPress={() => router.push('/onboarding')}
            />
          </Card>
        </Tile>
      ) : (
        <>
          {/* Hero journey card */}
          <Tile i={1}>
            <PressableCard
              tone="journey"
              size="hero"
              testID="home-progress"
              accessibilityLabel={`${t('home.heroTitle')} ${t('home.heroPercent', { percent: journey.progress.percent })}`}
              onPress={() => router.push('/journey')}
              style={{ gap: spacing.md }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ backgroundColor: palette.midnight, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 5 }}>
                  <Text variant="caption" style={{ color: palette.electricLime, fontFamily: 'Inter_600SemiBold' }}>
                    {t('tabs.journey')}
                  </Text>
                </View>
                <RouteLine
                  width={130}
                  height={48}
                  total={5}
                  done={Math.min(
                    4,
                    PHASES.filter(
                      (p) =>
                        journey.progress.byPhase[p].total > 0 &&
                        journey.progress.byPhase[p].completed === journey.progress.byPhase[p].total,
                    ).length,
                  )}
                />
              </View>
              <Text variant="heading" tone="onArea">
                {t('home.heroTitle')}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm }}>
                <Text variant="number" tone="onArea">
                  {journey.progress.percent}%
                </Text>
                <Text variant="label" tone="onAreaSecondary">
                  {t('home.progressSummary', { completed: journey.progress.completed, total: journey.progress.total })}
                </Text>
              </View>
              <ProgressBar
                value={journey.progress.percent}
                tone="onArea"
                label={t('home.progressSummary', { completed: journey.progress.completed, total: journey.progress.total })}
              />
              <Text variant="label" tone="onArea">
                {nextPhase ? t('home.nextMilestone', { phase: t(`phases.${nextPhase}`) }) : t('home.allMilestones')}
              </Text>
            </PressableCard>
          </Tile>

          {/* Next step */}
          {journey.next && nextTemplate ? (
            <Tile i={2}>
              <PressableCard
                tone="bureaucracy"
                size="lg"
                testID="home-next-action"
                onPress={() => router.push(`/task/${nextTemplate.id}`)}
                style={{ gap: spacing.sm }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text variant="label" tone="onAreaSecondary">
                    {t('home.nextBestAction')}
                  </Text>
                  <AreaSpot area="bureaucracy" icon={TASK_CATEGORY_VISUAL[nextTemplate.category].icon} size={56} onColor />
                </View>
                <Text variant="heading" tone="onArea">
                  {lg(nextTemplate.title, nextTemplate.germanTerm)}
                </Text>
                <Text tone="onAreaSecondary" numberOfLines={2}>
                  {l(nextTemplate.description)}
                </Text>
                <DeadlineBadge view={journey.next} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text variant="bodyStrong" tone="onArea">
                    {t('home.openTask')}
                  </Text>
                  <ArrowRight size={18} color={palette.midnight} />
                </View>
              </PressableCard>
            </Tile>
          ) : (
            <Card>
              <Text tone="secondary">{t('home.nextBestActionEmpty')}</Text>
            </Card>
          )}
        </>
      )}

      {/* Bento row: AI + deadlines */}
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <Tile i={3} style={{ flex: 1 }}>
          <PressableCard
            tone="ai"
            size="lg"
            onPress={() => router.push('/ask')}
            testID="home-ai"
            style={{ gap: spacing.sm, minHeight: 200 }}
          >
            <View
              style={{
                width: 60,
                height: 60,
                borderRadius: 30,
                backgroundColor: '#FFFFFF',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AiOrb size={50} />
            </View>
            <Text variant="cardTitle" tone="onArea">
              {t('home.aiTitle')}
            </Text>
            <Text variant="caption" tone="onAreaSecondary" numberOfLines={3}>
              {t('home.aiBody')}
            </Text>
            <View
              style={{
                marginTop: 'auto',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#FFFFFF',
                borderRadius: radius.pill,
                paddingHorizontal: 12,
                paddingVertical: 8,
              }}
            >
              <Text variant="caption" tone="onArea" numberOfLines={1} style={{ flex: 1 }}>
                {t('ask.submit')}
              </Text>
              <ArrowUpRight size={16} color={palette.midnight} />
            </View>
          </PressableCard>
        </Tile>
        <Tile i={4} style={{ flex: 1 }}>
          <PressableCard
            tone="education"
            size="lg"
            onPress={() => router.push(firstDeadline ? `/task/${firstDeadline.templateId}` : '/reminders')}
            style={{ gap: spacing.sm, minHeight: 200 }}
          >
            <AreaIcon area="education" icon={BellRing} size={44} onColor />
            <Text variant="cardTitle" tone="onArea">
              {t('home.deadlinesTitle')}
            </Text>
            <Text variant="number" tone="onArea" style={{ fontSize: 40, lineHeight: 44 }}>
              {journey?.deadlines.length ?? 0}
            </Text>
            <Text variant="caption" tone="onAreaSecondary" numberOfLines={2}>
              {firstDeadline?.daysUntilDue != null
                ? t('home.nextIn', { days: dueLabel(firstDeadline.daysUntilDue) })
                : t('home.deadlinesNone')}
            </Text>
          </PressableCard>
        </Tile>
      </View>

      {/* Quick tools */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
        {[
          {
            key: 'qaFindAuthority',
            body: 'libraryBody',
            icon: Landmark,
            area: 'bureaucracy' as const,
            href: '/explore?section=authorities',
          },
          { key: 'qaEmergency', body: 'emergencyBody', icon: PhoneCall, area: 'emergency' as const, href: '/emergency' },
          { key: 'reminders', body: 'remindersBody', icon: Bell, area: 'housing' as const, href: '/reminders/new' },
          { key: 'qaLibrary', body: 'libraryBody', icon: BookOpen, area: 'education' as const, href: '/explore' },
        ].map((a, i) => (
          <Tile key={a.key} i={5 + i} style={{ width: '47%', flexGrow: 1 }}>
            <PressableCard testID={`qa-${a.key}`} onPress={() => router.push(a.href)} style={{ gap: spacing.sm, minHeight: 132 }}>
              <AreaIcon area={a.area} icon={a.icon} size={40} />
              <Text variant="bodyStrong">{t(`home.${a.key}`)}</Text>
              <Text variant="caption" tone="secondary" numberOfLines={2}>
                {t(`home.${a.body}`)}
              </Text>
            </PressableCard>
          </Tile>
        ))}
      </View>

      {/* Letter helper + documents (real), community (planned, not interactive) */}
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <PressableCard
          tone="bureaucracy"
          size="lg"
          testID="home-letters"
          onPress={() => router.push('/letters')}
          style={{ flex: 1, gap: spacing.sm, minHeight: 168 }}
        >
          <AreaIcon area="bureaucracy" icon={Mail} size={40} onColor />
          <Text variant="cardTitle" tone="onArea">
            {t('home.letterTitle')}
          </Text>
          <Text variant="caption" tone="onAreaSecondary">
            {t('home.letterBody')}
          </Text>
        </PressableCard>
        <PressableCard
          tone="housing"
          size="lg"
          testID="home-documents"
          onPress={() => router.push('/documents')}
          style={{ flex: 1, gap: spacing.sm, minHeight: 168 }}
        >
          <AreaIcon area="housing" icon={FileText} size={40} onColor />
          <Text variant="cardTitle" tone="onArea">
            {t('home.documentsTitle')}
          </Text>
          <Text variant="caption" tone="onAreaSecondary">
            {expiringDocs > 0 ? t('home.expiringDocs', { count: expiringDocs }) : t('home.documentsBody')}
          </Text>
        </PressableCard>
      </View>
      <Card
        tone="community"
        size="lg"
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
        accessible
        accessibilityLabel={`${t('home.communityTitle')} – ${t('common.comingLater')}`}
        testID="qa-community"
      >
        <AreaIcon area="community" icon={Users} size={40} onColor />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="cardTitle" tone="onArea">
            {t('home.communityTitle')}
          </Text>
          <Text variant="caption" tone="onAreaSecondary">
            {t('home.communityBody')}
          </Text>
        </View>
        <Badge label={t('common.planned')} />
      </Card>

      {/* Discover */}
      <Text variant="heading" accessibilityRole="header">
        {t('home.discover')}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.md, paddingRight: spacing.lg }}
        style={{ marginHorizontal: -spacing.lg, paddingLeft: spacing.lg }}
      >
        {discover.map((article) => {
          const visual = ARTICLE_CATEGORY_VISUAL[article.category];
          return (
            <PressableCard
              key={article.id}
              tone={visual.area}
              size="lg"
              onPress={() => router.push(`/article/${article.id}`)}
              style={{ width: 240, minHeight: 190, gap: spacing.sm }}
            >
              <AreaSpot area={visual.area} icon={visual.icon} size={56} onColor />
              <Text variant="cardTitle" tone="onArea" numberOfLines={3}>
                {lg(article.title, article.germanTerm)}
              </Text>
              <Text variant="caption" tone="onAreaSecondary" numberOfLines={2}>
                {l(article.summary)}
              </Text>
            </PressableCard>
          );
        })}
      </ScrollView>
    </Screen>
  );
}
