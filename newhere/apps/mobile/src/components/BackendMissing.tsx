import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '@/store/appStore';
import { useTheme } from '@/theme/ThemeProvider';
import { Button, Card, Text } from './ui';

/** Shown instead of auth forms when the build has no backend (no fake login). */
export function BackendMissing() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const setSessionMode = useAppStore((s) => s.setSessionMode);
  return (
    <Card tone="muted" style={{ gap: spacing.md }} testID="backend-missing">
      <Text variant="heading">{t('auth.backendMissingTitle')}</Text>
      <Text tone="secondary">{t('auth.backendMissingBody')}</Text>
      <Button
        label={t('welcome.guest')}
        onPress={() => {
          setSessionMode('guest');
          router.replace('/home');
        }}
      />
    </Card>
  );
}
