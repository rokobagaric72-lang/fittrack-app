import { palette } from '@newhere/config';
import { router } from 'expo-router';
import { ArrowRight, Globe, PhoneCall } from 'lucide-react-native';
import { View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { GlobeHero } from '@/components/illustrations';
import { Button, Screen, Text } from '@/components/ui';
import { Wordmark } from '@/components/Wordmark';
import { useAppStore } from '@/store/appStore';
import { useTheme } from '@/theme/ThemeProvider';

export default function Welcome() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const reduce = useReducedMotion();
  const hasSeenIntro = useAppStore((s) => s.hasSeenIntro);
  const setSessionMode = useAppStore((s) => s.setSessionMode);
  const enter = (i: number) => (reduce ? undefined : FadeInDown.delay(120 + i * 90).duration(420));

  return (
    <Screen brand edges={['top', 'bottom']} testID="welcome-screen" contentStyle={{ flexGrow: 1, gap: spacing.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Wordmark size={28} />
        <Button
          label={t('welcome.changeLanguage')}
          icon={Globe}
          variant="ghostOnBrand"
          compact
          fullWidth={false}
          testID="welcome-language"
          onPress={() => router.push('/language')}
        />
      </View>

      <Animated.View entering={enter(0)} style={{ marginTop: spacing.sm }}>
        <GlobeHero size={230} />
      </Animated.View>

      <Animated.View entering={enter(1)} style={{ gap: spacing.sm }}>
        <Text variant="hero" tone="onBrand" accessibilityRole="header">
          {t('welcome.title')}
        </Text>
        <Text tone="onBrandSecondary" style={{ fontSize: 17, lineHeight: 25 }}>
          {t('welcome.subtitle')}
        </Text>
      </Animated.View>

      <Animated.View entering={enter(2)} style={{ gap: spacing.sm, marginTop: 'auto' }}>
        <Button
          label={t('welcome.getStarted')}
          variant="accent"
          iconRight={ArrowRight}
          testID="welcome-get-started"
          onPress={() => router.push(hasSeenIntro ? '/onboarding' : '/intro')}
        />
        <Button
          label={t('welcome.signIn')}
          variant="outlineOnBrand"
          testID="welcome-sign-in"
          onPress={() => router.push('/auth/sign-in')}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: spacing.sm }}>
          <Button
            label={t('welcome.guest')}
            variant="ghostOnBrand"
            compact
            fullWidth={false}
            testID="welcome-guest"
            onPress={() => {
              setSessionMode('guest');
              router.replace('/home');
            }}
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
        <Text variant="caption" center style={{ color: palette.digitalLavender, opacity: 0.9 }}>
          {t('common.independence')}
        </Text>
      </Animated.View>
    </Screen>
  );
}
