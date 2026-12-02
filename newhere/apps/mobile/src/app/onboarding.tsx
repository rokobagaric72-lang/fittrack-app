import {
  CITIZENSHIP,
  emptyProfile,
  deriveTaskViews,
  generateJourney,
  getTaskTemplate,
  sortByImportance,
  GERMAN_STATES,
  GOALS,
  localIsoDate,
  PURPOSES,
  SITUATIONS,
  type DateAnchor,
  type Goal,
  type Situation,
  type TaskView,
  type OnboardingProfile,
  type ProgressKey,
  type TriState,
} from '@newhere/domain';
import { SUPPORTED_LOCALES } from '@newhere/i18n';
import { onboardingProfileSchema } from '@newhere/validation';
import { router, useLocalSearchParams } from 'expo-router';
import { areaColors, palette } from '@newhere/config';
import {
  ArrowLeft,
  ArrowRight,
  Baby,
  Briefcase,
  ChevronDown,
  Globe2,
  GraduationCap,
  HeartHandshake,
  HelpCircle,
  Home,
  KeyRound,
  Landmark,
  Languages,
  Luggage,
  Plane,
  ShoppingBasket,
  Users,
  Wallet,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { DateField } from '@/components/DateField';
import { BrandDot, Float, Sparkle } from '@/components/illustrations';
import { PURPOSE_VISUAL, TASK_CATEGORY_VISUAL } from '@/components/illustrations/visuals';
import { Banner, BottomSheet, Button, Card, ChoiceCard, Chip, Input, OptionCard, ProgressBar, Screen, Text } from '@/components/ui';
import { useLocalized } from '@/hooks/useLocalized';
import { LanguageNotices } from '@/components/LanguageNotices';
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

const SITUATION_VISUAL = {
  planning: { area: 'bureaucracy', icon: Plane },
  just_arrived: { area: 'housing', icon: Luggage },
  living: { area: 'journey', icon: Home },
  helping: { area: 'community', icon: HeartHandshake },
} as const satisfies Record<Situation, unknown>;

const GOAL_VISUAL = {
  bureaucracy: { area: 'bureaucracy', icon: Landmark },
  housing: { area: 'housing', icon: KeyRound },
  study: { area: 'education', icon: GraduationCap },
  work: { area: 'work', icon: Briefcase },
  german: { area: 'language', icon: Languages },
  friends: { area: 'community', icon: Users },
  family: { area: 'family', icon: Baby },
  finances: { area: 'finance', icon: Wallet },
  everyday_life: { area: 'health', icon: ShoppingBasket },
} as const satisfies Record<Goal, unknown>;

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
  const [result, setResult] = useState<TaskView[] | null>(null);
  const { lg } = useLocalized();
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
    const today = localIsoDate(new Date());
    const views = deriveTaskViews(generateJourney(parsed.data, today), useAppStore.getState().taskStates, today);
    setResult(views);
  };

  const next = () => (index < STEPS.length - 1 ? setIndex(index + 1) : finish());
  const back = () => (index > 0 ? setIndex(index - 1) : router.back());
  const canContinue = step !== 'location' || !postalError;

  if (result !== null) {
    const open = sortByImportance(result.filter((v) => v.status !== 'completed' && v.status !== 'not_applicable'));
    const next = open.slice(0, 4);
    return (
      <Screen
        brand
        edges={['top', 'bottom']}
        contentStyle={{ flexGrow: 1, justifyContent: 'center', gap: spacing.xl }}
        footer={
          <Button
            label={t('onboarding.result.open')}
            variant="accent"
            iconRight={ArrowRight}
            testID="onboarding-open-plan"
            onPress={() => router.replace('/journey')}
          />
        }
      >
        <Animated.View entering={reduceMotion ? undefined : FadeIn.duration(400)} style={{ gap: spacing.sm }}>
          <Float distance={5}>
            <Sparkle size={36} />
          </Float>
          <Text variant="hero" tone="onBrand" accessibilityRole="header">
            {t('onboarding.result.title')}
          </Text>
          <Text tone="onBrandSecondary" testID="onboarding-result">
            {t('onboarding.result.body', { count: result.length })}
          </Text>
        </Animated.View>
        <View accessibilityRole="list">
          {next.map((view, i) => {
            const tpl = getTaskTemplate(view.templateId);
            if (!tpl) return null;
            const visual = TASK_CATEGORY_VISUAL[tpl.category];
            return (
              <Animated.View
                key={view.templateId}
                entering={reduceMotion ? undefined : FadeInDown.delay(250 + i * 140).duration(380)}
                style={{ flexDirection: 'row', gap: spacing.md }}
              >
                <View style={{ alignItems: 'center', width: 36 }}>
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      backgroundColor: i === 0 ? palette.electricLime : 'transparent',
                      borderWidth: 2.5,
                      borderColor: palette.electricLime,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text
                      variant="label"
                      style={{ color: i === 0 ? palette.midnight : palette.electricLime, fontFamily: 'PlusJakartaSans_800ExtraBold' }}
                    >
                      {i + 1}
                    </Text>
                  </View>
                  {i < next.length - 1 ? (
                    <View
                      style={{
                        flex: 1,
                        width: 0,
                        borderLeftWidth: 2.5,
                        borderStyle: 'dashed',
                        borderColor: 'rgba(201,250,117,0.5)',
                        minHeight: 26,
                      }}
                    />
                  ) : null}
                </View>
                <View style={{ flex: 1, paddingBottom: spacing.lg, gap: 4 }}>
                  <Text variant="cardTitle" tone="onBrand">
                    {lg(tpl.title, tpl.germanTerm)}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <BrandDot size={8} color={areaColors[visual.area]} />
                    <Text variant="caption" tone="onBrandSecondary">
                      {t(`phases.${view.phase}`)}
                    </Text>
                  </View>
                </View>
              </Animated.View>
            );
          })}
          {open.length > next.length ? (
            <Text variant="label" tone="onBrandSecondary" style={{ marginLeft: 48 }}>
              {t('onboarding.result.more', { count: open.length - next.length })}
            </Text>
          ) : null}
        </View>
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
        <LanguageNotices />
        {SUPPORTED_LOCALES.map((l) => (
          <ChoiceCard
            key={l}
            area={({ en: 'language', de: 'journey', ar: 'ai', uk: 'education' } as const)[l]}
            icon={Languages}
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
      <ChoiceCard
        key={s}
        area={SITUATION_VISUAL[s].area}
        icon={SITUATION_VISUAL[s].icon}
        label={t(`onboarding.situation.${s}`)}
        selected={draft.situation === s}
        testID={`situation-${s}`}
        onPress={() => update({ situation: s })}
      />
    )),
    purpose: PURPOSES.map((p) => (
      <ChoiceCard
        key={p}
        area={PURPOSE_VISUAL[p].area}
        icon={PURPOSE_VISUAL[p].icon}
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
          <ChoiceCard
            key={c}
            area={c === 'eu_eea_ch' ? 'bureaucracy' : c === 'third_country' ? 'ai' : 'community'}
            icon={c === 'unknown' ? HelpCircle : Globe2}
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
          <ChoiceCard
            key={g}
            multi
            area={GOAL_VISUAL[g].area}
            icon={GOAL_VISUAL[g].icon}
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
        <Text variant="display" accessibilityRole="header">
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
