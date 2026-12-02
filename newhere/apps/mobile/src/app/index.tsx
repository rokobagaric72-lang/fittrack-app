import { BRAND, palette } from '@newhere/config';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text as RNText, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { Text } from '@/components/ui';
import { useAppStore } from '@/store/appStore';

const SIZE = 52;
const DOT = SIZE * 0.24;

/**
 * Splash: a lime dot appears, glides into place, the wordmark reveals itself, and a soft
 * colour bloom opens. ~1.1 s total (0.3 s with reduced motion) – no artificial waiting beyond that.
 */
export default function Splash() {
  const { t } = useTranslation();
  const reduce = useReducedMotion();
  const sessionMode = useAppStore((s) => s.sessionMode);
  const locale = useAppStore((s) => s.locale);
  const [textWidth, setTextWidth] = useState(0);
  const [done, setDone] = useState(false);

  const dotScale = useSharedValue(reduce ? 1 : 0);
  const dotX = useSharedValue(0);
  const wordOpacity = useSharedValue(reduce ? 1 : 0);
  const bloom = useSharedValue(0);

  useEffect(() => {
    if (!textWidth) return;
    if (reduce) {
      const timer = setTimeout(() => setDone(true), 300);
      return () => clearTimeout(timer);
    }
    // Dot starts centred on screen, then moves to its place after the wordmark.
    dotX.value = -(textWidth / 2 + SIZE * 0.04);
    dotScale.value = withSpring(1, { damping: 10, stiffness: 180 });
    dotX.value = withDelay(300, withTiming(0, { duration: 420, easing: Easing.out(Easing.cubic) }));
    wordOpacity.value = withDelay(380, withTiming(1, { duration: 360 }));
    bloom.value = withDelay(750, withSequence(withTiming(1, { duration: 380, easing: Easing.out(Easing.quad) })));
    const timer = setTimeout(() => setDone(true), 1150);
    return () => clearTimeout(timer);
  }, [textWidth, reduce, dotScale, dotX, wordOpacity, bloom]);

  const dotStyle = useAnimatedStyle(() => ({ transform: [{ translateX: dotX.value }, { scale: dotScale.value }] }));
  const wordStyle = useAnimatedStyle(() => ({ opacity: wordOpacity.value, transform: [{ translateX: (1 - wordOpacity.value) * -12 }] }));
  const bloomStyle = useAnimatedStyle(() => ({ opacity: bloom.value * 0.35, transform: [{ scale: 0.2 + bloom.value * 2.2 }] }));

  if (done) return <Redirect href={sessionMode ? '/home' : '/welcome'} />;

  return (
    <View style={styles.container} accessible accessibilityLabel={t('splash.a11yLabel')} testID="splash">
      <Animated.View style={[styles.bloom, bloomStyle]} />
      <View style={styles.row}>
        <Animated.View style={wordStyle}>
          <RNText onLayout={(e) => setTextWidth(e.nativeEvent.layout.width)} maxFontSizeMultiplier={1.2} style={styles.word}>
            {BRAND.wordmark.replace(/\.$/, '')}
          </RNText>
        </Animated.View>
        <Animated.View style={[styles.dot, dotStyle]} />
      </View>
      <Animated.View entering={reduce ? undefined : FadeIn.delay(700).duration(350)}>
        <Text tone="onBrandSecondary" center>
          {BRAND.slogan[locale]}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: 24,
    backgroundColor: palette.midnight,
    overflow: 'hidden',
  },
  bloom: { position: 'absolute', width: 320, height: 320, borderRadius: 160, backgroundColor: palette.digitalLavender },
  row: { flexDirection: 'row', alignItems: 'flex-end' },
  word: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: SIZE,
    lineHeight: SIZE * 1.15,
    letterSpacing: -SIZE * 0.045,
    color: '#FFFFFF',
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    backgroundColor: palette.electricLime,
    marginLeft: SIZE * 0.04,
    marginBottom: SIZE * 0.2,
  },
});
