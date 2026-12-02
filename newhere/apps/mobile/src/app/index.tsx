import { BRAND } from '@newhere/config';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useReducedMotion, ZoomIn } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { Text } from '@/components/ui';
import { Wordmark } from '@/components/Wordmark';
import { useAppStore } from '@/store/appStore';
import { useTheme } from '@/theme/ThemeProvider';

/** Animated splash: wordmark + slogan on dark green, then route to the right place. */
export default function Splash() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const sessionMode = useAppStore((s) => s.sessionMode);
  const locale = useAppStore((s) => s.locale);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDone(true), reduceMotion ? 300 : 1500);
    return () => clearTimeout(timer);
  }, [reduceMotion]);

  if (done) return <Redirect href={sessionMode ? '/home' : '/welcome'} />;

  return (
    <View
      style={[styles.container, { backgroundColor: colors.brandSurface }]}
      accessible
      accessibilityLabel={t('splash.a11yLabel')}
      testID="splash"
    >
      <Animated.View entering={reduceMotion ? undefined : ZoomIn.duration(500).springify()}>
        <Wordmark size={52} />
      </Animated.View>
      <Animated.View entering={reduceMotion ? undefined : FadeInDown.delay(450).duration(500)}>
        <Text tone="onBrand" style={{ opacity: 0.85 }} center>
          {BRAND.slogan[locale]}
        </Text>
      </Animated.View>
      <Animated.View entering={reduceMotion ? undefined : FadeIn.delay(900)} />
    </View>
  );
}

const styles = StyleSheet.create({ container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 } });
