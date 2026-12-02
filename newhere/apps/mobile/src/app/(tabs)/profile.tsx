import { router } from 'expo-router';
import { Bell, LogOut, MessageSquare, Pencil, PhoneCall, Settings, ShieldCheck, UserRound } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card, ConfirmDialog, Divider, ListRow, Screen, Text } from '@/components/ui';
import { useAuth } from '@/lib/AuthProvider';
import { isBackendConfigured } from '@/lib/env';
import { useAppStore } from '@/store/appStore';
import { useTheme } from '@/theme/ThemeProvider';

export default function Profile() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const { session, email, signOut } = useAuth();
  const profile = useAppStore((s) => s.profile);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [busy, setBusy] = useState(false);

  const location = [profile?.location.city, profile?.location.state ? t(`states.${profile.location.state}`) : undefined]
    .filter(Boolean)
    .join(', ');

  return (
    <Screen testID="profile-screen">
      <Text variant="title" accessibilityRole="header">
        {t('profile.title')}
      </Text>
      <Card tone={session ? 'surface' : 'muted'} style={{ gap: spacing.sm }}>
        <UserRound size={28} />
        {session ? (
          <Text variant="bodyStrong">{t('profile.signedInAs', { email })}</Text>
        ) : (
          <>
            <Text variant="heading">{t('profile.guest')}</Text>
            <Text tone="secondary">{t('profile.guestBody')}</Text>
            {isBackendConfigured ? (
              <Button label={t('profile.createAccount')} onPress={() => router.push('/auth/sign-up')} testID="profile-create-account" />
            ) : (
              <Text variant="caption" tone="secondary">
                {t('common.demoMode')}
              </Text>
            )}
          </>
        )}
      </Card>

      {profile ? (
        <Card style={{ gap: spacing.xs }}>
          <Text variant="heading">{t('profile.myAnswers')}</Text>
          <Text tone="secondary">
            {t('profile.situation')}: {t(`onboarding.situation.${profile.situation}`)}
          </Text>
          <Text tone="secondary">
            {t('profile.purpose')}: {t(`onboarding.purpose.${profile.purpose}`)}
          </Text>
          {location ? (
            <Text tone="secondary">
              {t('profile.location')}: {location}
            </Text>
          ) : null}
        </Card>
      ) : null}

      <Card style={{ paddingVertical: spacing.xs }}>
        <ListRow
          title={t('profile.editAnswers')}
          icon={Pencil}
          onPress={() => router.push('/onboarding?step=situation')}
          testID="profile-edit-answers"
        />
        <Divider />
        <ListRow title={t('profile.reminders')} icon={Bell} onPress={() => router.push('/reminders')} testID="profile-reminders" />
        <Divider />
        <ListRow title={t('profile.settings')} icon={Settings} onPress={() => router.push('/settings')} testID="profile-settings" />
        <Divider />
        <ListRow title={t('profile.emergency')} icon={PhoneCall} onPress={() => router.push('/emergency')} />
        <Divider />
        <ListRow title={t('privacy.title')} icon={ShieldCheck} onPress={() => router.push('/privacy')} />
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
