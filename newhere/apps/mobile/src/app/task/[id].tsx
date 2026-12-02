import { getArticle, getTaskTemplate, localResourcesFor, USER_SETTABLE_STATUSES, type TaskStatus } from '@newhere/domain';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import {
  BadgeCheck,
  BellPlus,
  BookOpen,
  Building2,
  CalendarPlus,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  HelpCircle,
  MapPin,
} from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useReducedMotion, ZoomIn } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { DeadlineDetails } from '@/components/DeadlineInfo';
import { ContentLanguageNotice } from '@/components/LanguageNotices';
import { openOfficialUrl, SourceList } from '@/components/SourceList';
import { exportToCalendar } from '@/lib/calendar';
import {
  Badge,
  Banner,
  BottomSheet,
  Button,
  Card,
  EmptyState,
  ListRow,
  OptionCard,
  Screen,
  StatusPill,
  Text,
  useToast,
} from '@/components/ui';
import { useJourney } from '@/hooks/useJourney';
import { useLocalized } from '@/hooks/useLocalized';
import { haptics } from '@/lib/haptics';
import { useAppStore } from '@/store/appStore';
import { onArea } from '@newhere/config';
import { AreaSpot } from '@/components/illustrations';
import { TASK_CATEGORY_VISUAL } from '@/components/illustrations/visuals';
import { useTheme } from '@/theme/ThemeProvider';

export default function TaskDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const { l, lg, date } = useLocalized();
  const toast = useToast();
  const reduceMotion = useReducedMotion();
  const journey = useJourney();
  const setTaskStatus = useAppStore((s) => s.setTaskStatus);
  const toggleDocumentCheck = useAppStore((s) => s.toggleDocumentCheck);
  const checks = useAppStore((s) => (id ? s.documentChecks[id]?.checked : undefined)) ?? [];
  const city = useAppStore((s) => s.profile?.location.city);
  const [sheet, setSheet] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [sourceError, setSourceError] = useState(false);

  const template = id ? getTaskTemplate(id) : undefined;
  const view = journey?.views.find((v) => v.templateId === id);

  if (!template) {
    return (
      <Screen edges={[]}>
        <EmptyState icon={HelpCircle} title={t('task.notFound')} />
      </Screen>
    );
  }

  const status: TaskStatus = view?.status ?? 'not_started';
  const changeStatus = (to: TaskStatus) => {
    if (to === status) return;
    setTaskStatus(template.id, status, to);
    setSheet(false);
    if (to === 'completed') {
      haptics.success();
      setCelebrate(true);
      const phase = view?.phase;
      const phaseDone =
        !!phase &&
        (journey?.views ?? [])
          .filter((v) => v.phase === phase && v.templateId !== template.id)
          .every((v) => v.status === 'completed' || v.status === 'not_applicable');
      toast(phaseDone && phase ? `${t('journey.phaseDone')}: ${t(`milestones.${phase}`)}` : t('task.completedToast'));
      setTimeout(() => setCelebrate(false), 1500);
    }
  };
  const article = template.articleId ? getArticle(template.articleId) : undefined;
  const hours = template.estimatedMinutes >= 120;

  return (
    <Screen
      edges={[]}
      testID="task-detail"
      footer={
        <>
          {status !== 'completed' ? (
            <Button label={t('task.markDone')} icon={CheckCircle2} onPress={() => changeStatus('completed')} testID="task-mark-done" />
          ) : null}
          <Button label={t('task.changeStatus')} variant="secondary" onPress={() => setSheet(true)} testID="task-change-status" />
        </>
      }
    >
      <Stack.Screen options={{ title: t(`phases.${view?.phase ?? template.phase}`) }} />
      <ContentLanguageNotice />
      <Card tone={TASK_CATEGORY_VISUAL[template.category].area} size="hero" style={{ gap: spacing.md }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <AreaSpot
            area={TASK_CATEGORY_VISUAL[template.category].area}
            icon={TASK_CATEGORY_VISUAL[template.category].icon}
            size={72}
            onColor
          />
          {celebrate ? (
            <Animated.View entering={reduceMotion ? undefined : ZoomIn.springify()}>
              <CheckCircle2 size={40} color={onArea} accessibilityLabel={t('status.completed')} />
            </Animated.View>
          ) : null}
        </View>
        <Text variant="title" tone="onArea" accessibilityRole="header" testID="task-title">
          {lg(template.title, template.germanTerm)}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, alignItems: 'center' }}>
          <StatusPill status={status} />
          <Badge label={t(`priority.${template.priority}`)} tone="info" />
          <Badge
            label={
              hours
                ? t('common.hours', { count: Math.round(template.estimatedMinutes / 60) })
                : t('common.minutes', { count: template.estimatedMinutes })
            }
            icon={Clock}
          />
        </View>
      </Card>

      {view?.applicability === 'needs_verification' ? (
        <Card tone="warning" style={{ gap: spacing.sm }}>
          <Text tone="warning">{t('journey.needsVerificationHint')}</Text>
          {view.verificationFields.length > 0 ? (
            <Text variant="caption" tone="warning">
              {t('task.verificationFields', {
                fields: view.verificationFields.map((f) => t(`fields.${f.replace('progress.', '')}`)).join(', '),
              })}
            </Text>
          ) : null}
          <Button
            label={t('task.answerQuestions')}
            variant="secondary"
            compact
            fullWidth={false}
            onPress={() => router.push('/onboarding?step=residence')}
          />
        </Card>
      ) : null}

      <Card style={{ gap: spacing.sm }}>
        <Text variant="heading">{t('task.about')}</Text>
        <Text>{l(template.description)}</Text>
        {template.authority ? (
          <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}>
            <Building2 size={18} color={colors.primary} />
            <Text variant="label">
              {t('task.where')}: {t(`authorities.${template.authority}`)}
            </Text>
          </View>
        ) : null}
      </Card>

      {view?.deadline ? (
        <Card style={{ gap: spacing.sm }} testID="task-deadline">
          <Text variant="heading">{t('task.deadline')}</Text>
          <DeadlineDetails view={view} onAddDate={() => router.push('/onboarding?step=dates')} />
          {view.deadline.status === 'computed' && status !== 'completed' ? (
            <Button
              label={t('task.setReminder')}
              icon={BellPlus}
              variant="secondary"
              compact
              fullWidth={false}
              testID="task-set-reminder"
              onPress={() =>
                router.push(
                  `/reminders/new?taskId=${template.id}&date=${view.deadline?.status === 'computed' ? view.deadline.dueDate : ''}&kind=${view.deadline?.kind}`,
                )
              }
            />
          ) : null}
          {view.deadline.status === 'computed' && status !== 'completed' ? (
            <Button
              label={t('task.addToCalendar')}
              icon={CalendarPlus}
              variant="secondary"
              compact
              fullWidth={false}
              testID="task-add-calendar"
              onPress={async () => {
                if (view.deadline?.status !== 'computed') return;
                const ok = await exportToCalendar(
                  [
                    {
                      uid: `${template.id}@newhere`,
                      title: l(template.title),
                      date: view.deadline.dueDate,
                      description: l(view.deadline.basis),
                      alarmsDaysBefore: [7, 1],
                    },
                  ],
                  `${template.id}.ics`,
                ).catch(() => false);
                toast(ok ? t('calendar.exported') : t('calendar.unavailable'));
              }}
            />
          ) : null}
        </Card>
      ) : null}

      <Card style={{ gap: spacing.sm }}>
        <Text variant="heading">{t('task.steps')}</Text>
        {template.steps.map((s, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Text variant="bodyStrong" tone="primary">
              {i + 1}.
            </Text>
            <Text style={{ flex: 1 }}>{l(s)}</Text>
          </View>
        ))}
      </Card>

      <Card style={{ gap: spacing.sm }}>
        <Text variant="heading">{t('task.documents')}</Text>
        {template.requiredDocuments.length === 0 ? <Text tone="secondary">{t('task.noDocuments')}</Text> : null}
        {template.requiredDocuments.length > 0 ? (
          <Text variant="caption" tone="secondary">
            {t('task.checklistHint')} · {t('task.checklistProgress', { done: checks.length, total: template.requiredDocuments.length })}
          </Text>
        ) : null}
        {template.requiredDocuments.map((d, i) => {
          const done = checks.includes(i);
          const Icon = done ? CheckCircle2 : Circle;
          return (
            <Pressable
              key={i}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: done }}
              accessibilityLabel={l(d)}
              testID={`task-doc-${i}`}
              onPress={() => {
                haptics.tap();
                toggleDocumentCheck(template.id, i);
              }}
              style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'center', minHeight: 44 }}
            >
              <Icon size={22} color={done ? colors.successText : colors.textSecondary} />
              <Text style={{ flex: 1, textDecorationLine: done ? 'line-through' : 'none' }} tone={done ? 'secondary' : 'default'}>
                {l(d)}
              </Text>
            </Pressable>
          );
        })}
      </Card>

      {view && view.dependsOn.length > 0 ? (
        <Card style={{ gap: spacing.xs }}>
          <Text variant="heading">{t('task.dependsOn')}</Text>
          {view.dependsOn.map((dep) => {
            const d = getTaskTemplate(dep);
            const depView = journey?.views.find((v) => v.templateId === dep);
            return d ? (
              <ListRow
                key={dep}
                title={l(d.title)}
                right={depView ? <StatusPill status={depView.status} /> : undefined}
                onPress={() => router.push(`/task/${dep}`)}
              />
            ) : null;
          })}
        </Card>
      ) : null}

      {article ? (
        <Button label={t('task.relatedGuide')} icon={BookOpen} variant="secondary" onPress={() => router.push(`/article/${article.id}`)} />
      ) : null}

      {localResourcesFor(city, template.id).length > 0 ? (
        <Card tone="journey" size="lg" style={{ gap: spacing.sm }} testID="task-local">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <MapPin size={20} color={onArea} />
            <Text variant="heading" tone="onArea">
              {t('local.title', { city: localResourcesFor(city, template.id)[0]!.city })}
            </Text>
          </View>
          {localResourcesFor(city, template.id).map((r) => (
            <View key={r.id} style={{ gap: spacing.xs, paddingVertical: spacing.xs }}>
              <Text variant="bodyStrong" tone="onArea">
                {l(r.title)}
              </Text>
              <Text variant="caption" tone="onAreaSecondary">
                {l(r.description)}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <BadgeCheck size={14} color={onArea} />
                <Text variant="caption" tone="onAreaSecondary">
                  {l(r.verification)} · {t('local.verified', { date: date(r.verifiedAt) })}
                </Text>
              </View>
              <Button
                label={t('common.open')}
                icon={ExternalLink}
                variant="primary"
                compact
                fullWidth={false}
                onPress={async () => setSourceError(!(await openOfficialUrl(r.url)))}
              />
            </View>
          ))}
          <Text variant="caption" tone="onAreaSecondary">
            {t('local.pilot')}
          </Text>
        </Card>
      ) : null}

      <Card style={{ gap: spacing.sm }}>
        <Text variant="heading">{t('task.sources')}</Text>
        <SourceList sourceIds={template.sourceIds} onError={() => setSourceError(true)} />
        {sourceError ? <Banner tone="error" text={t('errors.sourceUnavailable')} /> : null}
      </Card>
      <Banner tone="warning" text={t('task.reviewNotice')} />

      <BottomSheet visible={sheet} title={t('task.changeStatus')} onClose={() => setSheet(false)}>
        {USER_SETTABLE_STATUSES.map((s) => (
          <OptionCard
            key={s}
            label={t(`status.${s}`)}
            selected={status === s}
            onPress={() => changeStatus(s)}
            testID={`status-option-${s}`}
          />
        ))}
      </BottomSheet>
    </Screen>
  );
}
