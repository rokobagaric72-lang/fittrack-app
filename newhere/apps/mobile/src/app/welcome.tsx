import { BRAND } from '@newhere/config';
import { router } from 'expo-router';
import { Globe, PhoneCall } from 'lucide-react-native';
import { View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { Button, Screen, Text } from '@/components/ui';
import { Wordmark } from '@/components/Wordmark';
import { useAppStore } from '@/store/appStore';
import { useTheme } from '@/theme/ThemeProvider';

export default function Welcome() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const reduceMotion = useReducedMotion();
  const locale = useAppStore((s) => s.locale);
  const hasSeenIntro = useAppStore((s) => s.hasSeenIntro);
  const setSessionMode = useAppStore((s) => s.setSessionMode);

  return (
    <Screen
      brand
      edges={['top', 'bottom']}
      testID="welcome-screen"
      contentStyle={{ flexGrow: 1, justifyContent: 'center' }}
      footer={
        <View style={{ gap: spacing.sm }}>
          <Button
            label={t('welcome.getStarted')}
            variant="onBrand"
            testID="welcome-get-started"
            onPress={() => router.push(hasSeenIntro ? '/onboarding' : '/intro')}
          />
          <Button label={t('welcome.signIn')} variant="secondary" testID="welcome-sign-in" onPress={() => router.push('/auth/sign-in')} />
          <Button
            label={t('welcome.guest')}
            variant="ghostOnBrand"
            testID="welcome-guest"
            onPress={() => {
              setSessionMode('guest');
              router.replace('/home');
            }}
          />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: spacing.sm }}>
            <Button
              label={t('welcome.changeLanguage')}
              icon={Globe}
              variant="ghostOnBrand"
              compact
              fullWidth={false}
              testID="welcome-language"
              onPress={() => router.push('/language')}
            />
            <Button
              label={t('welcome.emergency')}
              icon={PhoneCall}
              variant="ghostOnBrand"
              compact
              fullWidth={false}
              onPress={() => router.push('/emergency')}
            />
          </View>
        </View>
      }
    >
      <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(500)} style={{ gap: spacing.md }}>
        <Wordmark size={44} />
        <Text variant="title" tone="onBrand">
          {BRAND.slogan[locale]}
        </Text>
        <Text tone="onBrand" style={{ opacity: 0.85 }}>
          {t('welcome.subtitle')}
        </Text>
        <Text variant="caption" tone="onBrand" style={{ opacity: 0.7 }}>
          {t('common.independence')}
        </Text>
      </Animated.View>
    </Screen>
  );
}
