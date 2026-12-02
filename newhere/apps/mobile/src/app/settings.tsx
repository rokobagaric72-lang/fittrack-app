import { SUPPORTED_LOCALES } from '@newhere/i18n';
import { emailSchema } from '@newhere/validation';
import { router } from 'expo-router';
import { Download, LogOut, Trash2, UserX } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Linking, Switch, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Banner, Button, Card, Chip, ConfirmDialog, Divider, Input, ListRow, OptionCard, Screen, Text, useToast } from '@/components/ui';
import { LanguageNotices } from '@/components/LanguageNotices';
import { useAuth } from '@/lib/AuthProvider';
import { env } from '@/lib/env';
import { localExport, shareJson } from '@/lib/exportData';
import {
  cancelReminderNotifications,
  getNotificationPermission,
  requestNotificationPermission,
  type PermissionState,
} from '@/lib/notifications';
import { authErrorKey } from '@/lib/supabase';
import { useAppStore, type ThemePreference } from '@/store/appStore';
import { useTheme } from '@/theme/ThemeProvider';

type Confirm = 'local' | 'account' | null;

export default function Settings() {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const toast = useToast();
  const auth = useAuth();
  const store = useAppStore();
  const [permission, setPermission] = useState<PermissionState>('undetermined');
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newEmail, setNewEmail] = useState('');

  useEffect(() => {
    void getNotificationPermission().then(setPermission);
  }, []);

  const run = async (fn: () => Promise<void>) => {
    setError(null);
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError(t(authErrorKey(e)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen edges={[]} testID="settings-screen">
      <Text variant="heading" accessibilityRole="header">
        {t('settings.language')}
      </Text>
      {SUPPORTED_LOCALES.map((l) => (
        <OptionCard
          key={l}
          label={t(`languages.${l}`)}
          selected={store.locale === l}
          onPress={() => store.setLocale(l)}
          testID={`settings-language-${l}`}
        />
      ))}
      <LanguageNotices />{' '}
      <Text variant="heading" accessibilityRole="header">
        {t('settings.appearance')}
      </Text>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        {(['system', 'light', 'dark'] as ThemePreference[]).map((th) => (
          <Chip
            key={th}
            label={t(`settings.theme${th[0]!.toUpperCase()}${th.slice(1)}`)}
            selected={store.theme === th}
            onPress={() => store.setTheme(th)}
            testID={`theme-${th}`}
          />
        ))}
      </View>
      <Text variant="heading" accessibilityRole="header">
        {t('settings.notifications')}
      </Text>
      <Card style={{ gap: spacing.sm }}>
        <Text tone="secondary">{t('settings.notificationsBody')}</Text>
        {permission === 'unsupported' ? (
          <Text variant="caption" tone="secondary">
            {t('reminders.notificationsUnavailable')}
          </Text>
        ) : null}
        {permission === 'undetermined' ? (
          <Button
            label={t('settings.enableNotifications')}
            variant="secondary"
            onPress={async () => setPermission(await requestNotificationPermission())}
          />
        ) : null}
        {permission === 'denied' ? (
          <>
            <Text tone="warning">{t('settings.notificationsDenied')}</Text>
            <Button label={t('settings.openSystemSettings')} variant="secondary" onPress={() => void Linking.openSettings()} />
          </>
        ) : null}
        <Text variant="label">{t('settings.reminderTime')}</Text>
        <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
          {[8, 9, 12, 18].map((h) => (
            <Chip
              key={h}
              label={`${String(h).padStart(2, '0')}:00`}
              selected={store.reminderHour === h}
              onPress={() => store.setReminderHour(h)}
            />
          ))}
        </View>
      </Card>
      <Text variant="heading" accessibilityRole="header">
        {t('settings.privacy')}
      </Text>
      <Card style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">{t('settings.consentPersonalization')}</Text>
            <Text variant="caption" tone="secondary">
              {t('settings.consentPersonalizationBody')}
            </Text>
          </View>
          <Switch
            value={store.consentPersonalization}
            onValueChange={(v) => (v ? router.push('/onboarding') : store.setConsentPersonalization(false))}
            accessibilityLabel={t('settings.consentPersonalization')}
            trackColor={{ true: colors.primary, false: colors.border }}
            testID="consent-switch"
          />
        </View>
        <Divider />
        <ListRow
          title={t('settings.exportData')}
          icon={Download}
          testID="settings-export"
          onPress={() =>
            run(async () => {
              const data = auth.session ? await auth.exportData() : localExport();
              await shareJson(data);
              toast(t('settings.exportDone'));
            })
          }
        />
        <Divider />
        <ListRow
          title={t('settings.deleteLocal')}
          icon={Trash2}
          destructive
          onPress={() => setConfirm('local')}
          testID="settings-delete-local"
        />
        {auth.session ? (
          <>
            <Divider />
            <ListRow
              title={t('settings.deleteAccount')}
              icon={UserX}
              destructive
              onPress={() => setConfirm('account')}
              testID="settings-delete-account"
            />
          </>
        ) : null}
      </Card>
      {auth.session ? (
        <>
          <Text variant="heading" accessibilityRole="header">
            {t('settings.account')}
          </Text>
          <Card style={{ gap: spacing.sm }}>
            <Input
              label={t('settings.newEmail')}
              value={newEmail}
              onChangeText={setNewEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />
            <Button
              label={t('settings.changeEmail')}
              variant="secondary"
              disabled={!emailSchema.safeParse(newEmail).success}
              onPress={() =>
                run(async () => {
                  await auth.updateEmail(emailSchema.parse(newEmail));
                  toast(t('settings.changeEmailSent'));
                  setNewEmail('');
                })
              }
            />
            <Divider />
            <ListRow
              title={t('auth.signOut')}
              icon={LogOut}
              onPress={() =>
                run(async () => {
                  await auth.signOut();
                  router.replace('/welcome');
                })
              }
            />
          </Card>
        </>
      ) : null}
      {error ? <Banner tone="error" text={error} /> : null}
      <Text variant="heading" accessibilityRole="header">
        {t('settings.legal')}
      </Text>
      <Card style={{ gap: spacing.sm }}>
        <Text variant="caption" tone="secondary">
          {t('settings.disclaimer')}
        </Text>
        <Text variant="caption" tone="secondary">
          {t('common.independence')}
        </Text>
        <Text variant="caption" tone="secondary">
          {t('settings.plannedFeatures')}
        </Text>
        <Text variant="caption" tone="secondary">
          {t('settings.version', { version: env.appVersion })}
        </Text>
      </Card>
      <ConfirmDialog
        visible={confirm !== null}
        title={confirm === 'account' ? t('settings.deleteAccount') : t('settings.deleteLocal')}
        message={confirm === 'account' ? t('settings.deleteAccountConfirm') : t('settings.deleteLocalConfirm')}
        confirmLabel={t('common.delete')}
        destructive
        loading={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={() =>
          run(async () => {
            if (confirm === 'account') {
              await auth.deleteAccount();
              toast(t('settings.deleteAccountDone'));
            } else {
              await cancelReminderNotifications(store.reminders.flatMap((r) => r.notificationIds));
              store.resetLocalData();
            }
            setConfirm(null);
            router.replace('/welcome');
          })
        }
      />
    </Screen>
  );
}
