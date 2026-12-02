import {
  CITIZENSHIP,
  emptyProfile,
  generateJourney,
  GERMAN_STATES,
  GOALS,
  localIsoDate,
  PURPOSES,
  SITUATIONS,
  type DateAnchor,
  type OnboardingProfile,
  type ProgressKey,
  type TriState,
} from '@newhere/domain';
import { SUPPORTED_LOCALES } from '@newhere/i18n';
import { onboardingProfileSchema } from '@newhere/validation';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, ChevronDown, PartyPopper } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { DateField } from '@/components/DateField';
import { Banner, BottomSheet, Button, Card, Chip, Input, OptionCard, ProgressBar, Screen, Text } from '@/components/ui';
import { useAppStore } from '@/store/appStore';
import { useTheme } from '@/theme/ThemeProvider';

const STEPS = ['language', 'situation', 'purpose', 'residence', 'location', 'dates', 'progress', 'goals'] as const;
type Step = (typeof STEPS)[number];
const OPTIONAL: ReadonlySet<Step> = new Set(['residence', 'location', 'dates', 'progress', 'goals']);

function relevantDates(p: OnboardingProfile): DateAnchor[] {
  const dates: DateAnchor[] = [];
  if (p.situation === 'planning' || p.situation === 'helping') dates.push('plannedEntry');
  else dates.push('actualEntry');
  dates.push('moveIn');
  if (p.purpose === 'study') dates.push('studyStart');
  if (p.purpose === 'work') dates.push('workStart');
  if (p.purpose === 'vocational_training') dates.push('trainingStart');
  if (p.citizenship !== 'eu_eea_ch') dates.push('permitExpiry');
  return dates;
}

const PROGRESS_ORDER: ProgressKey[] = [
  'hasHousing',
  'registeredAddress',
  'hasHealthInsurance',
  'hasBankAccount',
  'hasAdmissionOrContract',
  'hasChildren',
];

export default function Onboarding() {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const reduceMotion = useReducedMotion();
  const params = useLocalSearchParams<{ step?: string }>();
  const stored = useAppStore((s) => s.profile);
  const locale = useAppStore((s) => s.locale);
  const setLocale = useAppStore((s) => s.setLocale);
  const saveProfile = useAppStore((s) => s.saveProfile);
  const isEdit = stored !== null;

  const [draft, setDraft] = useState<OnboardingProfile>(() => stored ?? { ...emptyProfile(locale), locale });
  const initialIndex = Math.max(0, STEPS.indexOf((params.step as Step) ?? 'language'));
  const [index, setIndex] = useState(initialIndex);
  const [stateSheet, setStateSheet] = useState(false);
  const [result, setResult] = useState<number | null>(null);
  const step = STEPS[index]!;

  const update = (patch: Partial<OnboardingProfile>) => setDraft((d) => ({ ...d, ...patch }));
  const postalError = draft.location.postalCode && !/^\d{5}$/.test(draft.location.postalCode) ? t('errors.invalidPostalCode') : undefined;

  const finish = () => {
    const parsed = onboardingProfileSchema.safeParse({ ...draft, locale });
    if (!parsed.success) return;
    saveProfile(parsed.data);
    if (isEdit) {
      router.back();
      return;
    }
    setResult(generateJourney(parsed.data, localIsoDate(new Date())).tasks.length);
  };

  const next = () => (index < STEPS.length - 1 ? setIndex(index + 1) : finish());
  const back = () => (index > 0 ? setIndex(index - 1) : router.back());
  const canContinue = step !== 'location' || !postalError;

  if (result !== null) {
    return (
      <Screen
        edges={['top', 'bottom']}
        contentStyle={{ flexGrow: 1, justifyContent: 'center' }}
        footer={<Button label={t('onboarding.result.open')} testID="onboarding-open-plan" onPress={() => router.replace('/journey')} />}
      >
        <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(400)} style={{ alignItems: 'center', gap: spacing.md }}>
          <PartyPopper size={56} color={colors.primary} />
          <Text variant="title" center accessibilityRole="header">
            {t('onboarding.result.title')}
          </Text>
          <Text tone="secondary" center testID="onboarding-result">
            {t('onboarding.result.body', { count: result })}
          </Text>
        </Animated.View>
      </Screen>
    );
  }

  const triOptions = (value: TriState | undefined, onSelect: (v: TriState) => void, testID: string) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
      {(['yes', 'no', 'unknown'] as const).map((v) => (
        <Chip
          key={v}
          label={v === 'unknown' ? t('common.dontKnow') : t(`common.${v}`)}
          selected={value === v}
          onPress={() => onSelect(v)}
          testID={`${testID}-${v}`}
        />
      ))}
    </View>
  );

  const content: Record<Step, ReactNode> = {
    language: (
      <>
        <Text tone="secondary">{t('onboarding.language.hint')}</Text>
        {SUPPORTED_LOCALES.map((l) => (
          <OptionCard
            key={l}
            label={t(`languages.${l}`)}
            selected={locale === l}
            testID={`onboarding-language-${l}`}
            onPress={() => {
              setLocale(l);
              update({ locale: l });
            }}
          />
        ))}
      </>
    ),
    situation: SITUATIONS.map((s) => (
      <OptionCard
        key={s}
        label={t(`onboarding.situation.${s}`)}
        selected={draft.situation === s}
        testID={`situation-${s}`}
        onPress={() => update({ situation: s })}
      />
    )),
    purpose: PURPOSES.map((p) => (
      <OptionCard
        key={p}
        label={t(`onboarding.purpose.${p}`)}
        selected={draft.purpose === p}
        testID={`purpose-${p}`}
        onPress={() => update({ purpose: p })}
      />
    )),
    residence: (
      <>
        <Banner text={t('onboarding.residence.why')} />
        <Text variant="bodyStrong">{t('onboarding.residence.citizenship')}</Text>
        {CITIZENSHIP.map((c) => (
          <OptionCard
            key={c}
            label={c === 'unknown' ? t('common.dontKnow') : t(`onboarding.residence.${c}`)}
            selected={draft.citizenship === c}
            testID={`citizenship-${c}`}
            onPress={() => update({ citizenship: c })}
          />
        ))}
        {draft.citizenship !== 'eu_eea_ch' ? (
          <>
            <Text variant="bodyStrong">{t('onboarding.residence.hasVisa')}</Text>
            {triOptions(draft.hasVisa, (v) => update({ hasVisa: v }), 'visa')}
            <Text variant="bodyStrong">{t('onboarding.residence.hasResidencePermit')}</Text>
            {triOptions(draft.hasResidencePermit, (v) => update({ hasResidencePermit: v }), 'permit')}
          </>
        ) : null}
      </>
    ),
    location: (
      <>
        <Card tone="muted" style={{ gap: spacing.xs }}>
          <Text variant="label">{t('onboarding.location.country')}</Text>
          <Text variant="bodyStrong">{t('onboarding.location.germany')}</Text>
          <Text variant="caption" tone="secondary">
            {t('onboarding.location.otherCountriesLater')}
          </Text>
        </Card>
        <View style={{ gap: spacing.xs }}>
          <Text variant="label">{t('onboarding.location.state')}</Text>
          <Pressable
            accessibilityRole="button"
            testID="state-select"
            onPress={() => setStateSheet(true)}
            style={{
              minHeight: 52,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 12,
              paddingHorizontal: spacing.md,
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.surface,
            }}
          >
            <Text style={{ flex: 1 }} tone={draft.location.state ? 'default' : 'secondary'}>
              {draft.location.state ? t(`states.${draft.location.state}`) : t('onboarding.location.selectState')}
            </Text>
            <ChevronDown size={20} color={colors.textSecondary} />
          </Pressable>
        </View>
        <Input
          label={t('onboarding.location.city')}
          placeholder={t('onboarding.location.cityPlaceholder')}
          value={draft.location.city ?? ''}
          testID="city-input"
          onChangeText={(city) => update({ location: { ...draft.location, city: city || undefined } })}
        />
        <Input
          label={`${t('onboarding.location.postalCode')} (${t('common.optional')})`}
          value={draft.location.postalCode ?? ''}
          keyboardType="number-pad"
          maxLength={5}
          error={postalError}
          onChangeText={(postalCode) => update({ location: { ...draft.location, postalCode: postalCode || undefined } })}
        />
        <BottomSheet visible={stateSheet} title={t('onboarding.location.selectState')} onClose={() => setStateSheet(false)}>
          {GERMAN_STATES.map((s) => (
            <OptionCard
              key={s}
              label={t(`states.${s}`)}
              selected={draft.location.state === s}
              testID={`state-${s}`}
              onPress={() => {
                update({ location: { ...draft.location, state: s } });
                setStateSheet(false);
              }}
            />
          ))}
        </BottomSheet>
      </>
    ),
    dates: (
      <>
        <Banner text={t('onboarding.dates.why')} />
        {relevantDates(draft).map((anchor) => (
          <DateField
            key={anchor}
            label={`${t(`onboarding.dates.${anchor}`)} (${t('common.optional')})`}
            value={draft.dates[anchor]}
            testID={`date-${anchor}`}
            onChange={(value) => {
              const dates = { ...draft.dates };
              if (value) dates[anchor] = value;
              else delete dates[anchor];
              update({ dates });
            }}
          />
        ))}
      </>
    ),
    progress: PROGRESS_ORDER.map((key) => (
      <View key={key} style={{ gap: spacing.sm }}>
        <Text variant="bodyStrong">{t(`onboarding.progress.${key}`)}</Text>
        {triOptions(draft.progress[key], (v) => update({ progress: { ...draft.progress, [key]: v } }), `progress-${key}`)}
      </View>
    )),
    goals: (
      <>
        <Text tone="secondary">{t('onboarding.goals.hint')}</Text>
        {GOALS.map((g) => (
          <OptionCard
            key={g}
            multi
            label={t(`onboarding.goals.${g}`)}
            selected={draft.goals.includes(g)}
            testID={`goal-${g}`}
            onPress={() => update({ goals: draft.goals.includes(g) ? draft.goals.filter((x) => x !== g) : [...draft.goals, g] })}
          />
        ))}
      </>
    ),
  };

  const title = step === 'language' ? t('onboarding.language.title') : t(`onboarding.${step}.title`);

  return (
    <Screen
      edges={['top', 'bottom']}
      testID="onboarding-screen"
      footer={
        <>
          <Button
            label={index === STEPS.length - 1 ? (isEdit ? t('onboarding.saveChanges') : t('onboarding.finish')) : t('common.continue')}
            onPress={next}
            disabled={!canContinue}
            testID="onboarding-next"
          />
          {OPTIONAL.has(step) && index < STEPS.length - 1 ? (
            <Button label={t('onboarding.skipQuestion')} variant="ghost" onPress={() => setIndex(index + 1)} testID="onboarding-skip" />
          ) : null}
        </>
      }
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Pressable
          onPress={back}
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          hitSlop={12}
          style={{ minHeight: 44, minWidth: 44, justifyContent: 'center' }}
        >
          <ArrowLeft size={24} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text variant="caption" tone="secondary">
            {t('onboarding.stepOf', { current: index + 1, total: STEPS.length })}
          </Text>
          <ProgressBar
            value={((index + 1) / STEPS.length) * 100}
            label={t('onboarding.stepOf', { current: index + 1, total: STEPS.length })}
            height={6}
          />
        </View>
      </View>
      <Animated.View key={step} entering={reduceMotion ? undefined : FadeIn.duration(250)} style={{ gap: spacing.md }}>
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>
        {content[step]}
        {index === 0 ? (
          <Text variant="caption" tone="secondary">
            {t('onboarding.privacyNote')}
          </Text>
        ) : null}
      </Animated.View>
    </Screen>
  );
}
