import { palette } from '@newhere/config';
import { PHASES } from '@newhere/domain';
import { router } from 'expo-router';
import {
  Bell,
  Languages,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Pencil,
  PhoneCall,
  Settings,
  ShieldCheck,
  Trophy,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AreaIcon } from '@/components/illustrations';
import { PHASE_VISUAL } from '@/components/illustrations/visuals';
import { Button, Card, ConfirmDialog, Divider, ListRow, ProgressBar, Screen, Text } from '@/components/ui';
import { useJourney } from '@/hooks/useJourney';
import { useAuth } from '@/lib/AuthProvider';
import { isBackendConfigured } from '@/lib/env';
import { useAppStore } from '@/store/appStore';
import { useTheme } from '@/theme/ThemeProvider';

function Pill({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(255,255,255,0.12)',
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 6,
      }}
    >
      {icon}
      <Text variant="caption" tone="onBrand">
        {children}
      </Text>
    </View>
  );
}

export default function Profile() {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const { session, email, signOut } = useAuth();
  const journey = useJourney();
  const profile = useAppStore((s) => s.profile);
  const locale = useAppStore((s) => s.locale);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [busy, setBusy] = useState(false);

  const location = [profile?.location.city, profile?.location.state ? t(`states.${profile.location.state}`) : undefined]
    .filter(Boolean)
    .join(', ');
  const initial = (email?.[0] ?? '').toUpperCase();

  return (
    <Screen testID="profile-screen">
      <Text variant="display" accessibilityRole="header">
        {t('profile.title')}
      </Text>

      <Card tone="brand" size="hero" style={{ gap: spacing.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View
            style={{
              width: 72,
              height: 72,
              borderRadius: 36,
              backgroundColor: palette.digitalLavender,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {initial ? (
              <Text variant="title" tone="onArea">
                {initial}
              </Text>
            ) : (
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  backgroundColor: palette.electricLime,
                  borderWidth: 3,
                  borderColor: palette.midnight,
                }}
              />
            )}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="heading" tone="onBrand" numberOfLines={1}>
              {session ? email : t('profile.guest')}
            </Text>
            {profile ? (
              <Text variant="caption" tone="onBrandSecondary" numberOfLines={2}>
                {t(`onboarding.purpose.${profile.purpose}`)}
              </Text>
            ) : null}
          </View>
        </View>
        {journey ? (
          <View style={{ gap: spacing.sm }}>
            <Text variant="label" tone="onBrand">
              {t('profile.journeyProgress', { percent: journey.progress.percent })}
            </Text>
            <ProgressBar
              value={journey.progress.percent}
              tone="onBrand"
              label={t('profile.journeyProgress', { percent: journey.progress.percent })}
            />
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          <Pill icon={<Languages size={14} color={palette.electricLime} />}>{t(`languages.${locale}`)}</Pill>
          {location ? <Pill icon={<MapPin size={14} color={palette.electricLime} />}>{location}</Pill> : null}
        </View>
        {!session ? (
          <View style={{ gap: spacing.sm }}>
            <Text variant="caption" tone="onBrandSecondary">
              {isBackendConfigured ? t('profile.guestBody') : t('common.demoMode')}
            </Text>
            {isBackendConfigured ? (
              <Button
                label={t('profile.createAccount')}
                variant="accent"
                onPress={() => router.push('/auth/sign-up')}
                testID="profile-create-account"
              />
            ) : null}
          </View>
        ) : null}
      </Card>

      {journey ? (
        <>
          <Text variant="heading" accessibilityRole="header">
            {t('profile.achievements')}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {PHASES.filter((p) => journey.progress.byPhase[p].total > 0).map((phase) => {
              const stats = journey.progress.byPhase[phase];
              const done = stats.completed === stats.total;
              const visual = PHASE_VISUAL[phase];
              return (
                <Card
                  key={phase}
                  tone={done ? visual.area : 'muted'}
                  style={{ width: '47%', flexGrow: 1, gap: spacing.sm, borderRadius: radius.lg }}
                  accessible
                  accessibilityLabel={`${t(`phases.${phase}`)}: ${done ? t(`milestones.${phase}`) : t('milestones.locked', { completed: stats.completed, total: stats.total })}`}
                >
                  {done ? <AreaIcon area={visual.area} icon={Trophy} size={36} onColor /> : <Lock size={22} color={colors.textSecondary} />}
                  <Text variant="label" tone={done ? 'onArea' : 'default'}>
                    {t(`phases.${phase}`)}
                  </Text>
                  <Text variant="caption" tone={done ? 'onAreaSecondary' : 'secondary'}>
                    {done ? t(`milestones.${phase}`) : t('milestones.locked', { completed: stats.completed, total: stats.total })}
                  </Text>
                </Card>
              );
            })}
          </View>
        </>
      ) : null}

      {profile && profile.goals.length > 0 ? (
        <>
          <Text variant="heading" accessibilityRole="header">
            {t('profile.goals')}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {profile.goals.map((g) => (
              <View
                key={g}
                style={{
                  borderRadius: radius.pill,
                  borderWidth: 1.5,
                  borderColor: colors.border,
                  paddingHorizontal: spacing.md,
                  paddingVertical: 6,
                  backgroundColor: colors.surface,
                }}
              >
                <Text variant="label">{t(`onboarding.goals.${g}`)}</Text>
              </View>
            ))}
          </View>
        </>
      ) : null}

      <Text variant="label" tone="secondary">
        {t('profile.sectionPlan')}
      </Text>
      <Card style={{ paddingVertical: spacing.xs }}>
        <ListRow
          title={t('profile.editAnswers')}
          icon={Pencil}
          onPress={() => router.push('/onboarding?step=situation')}
          testID="profile-edit-answers"
        />
        <Divider />
        <ListRow title={t('profile.reminders')} icon={Bell} onPress={() => router.push('/reminders')} testID="profile-reminders" />
      </Card>

      <Text variant="label" tone="secondary">
        {t('profile.sectionApp')}
      </Text>
      <Card style={{ paddingVertical: spacing.xs }}>
        <ListRow title={t('profile.settings')} icon={Settings} onPress={() => router.push('/settings')} testID="profile-settings" />
        <Divider />
        <ListRow title={t('privacy.title')} icon={ShieldCheck} onPress={() => router.push('/privacy')} />
      </Card>

      <Text variant="label" tone="secondary">
        {t('profile.sectionHelp')}
      </Text>
      <Card style={{ paddingVertical: spacing.xs }}>
        <ListRow title={t('profile.emergency')} icon={PhoneCall} onPress={() => router.push('/emergency')} />
        {session ? (
          <>
            <Divider />
            <ListRow title={t('profile.feedback')} icon={MessageSquare} onPress={() => router.push('/feedback')} />
            <Divider />
            <ListRow title={t('auth.signOut')} icon={LogOut} destructive onPress={() => setConfirmSignOut(true)} />
          </>
        ) : null}
      </Card>
      <Text variant="caption" tone="secondary" center>
        {t('common.independence')}
      </Text>

      <ConfirmDialog
        visible={confirmSignOut}
        title={t('auth.signOut')}
        message={t('settings.deleteLocalConfirm')}
        confirmLabel={t('auth.signOut')}
        loading={busy}
        onCancel={() => setConfirmSignOut(false)}
        onConfirm={async () => {
          setBusy(true);
          try {
            await signOut();
          } finally {
            setBusy(false);
            setConfirmSignOut(false);
            router.replace('/welcome');
          }
        }}
      />
    </Screen>
  );
}
