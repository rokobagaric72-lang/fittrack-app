import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '@/theme/ThemeProvider';

interface ProgressBarProps {
  value: number; // 0..100
  label: string;
  tone?: 'primary' | 'onBrand';
  height?: number;
}

/** Animated progress bar (animation disabled when the system asks for reduced motion). */
export function ProgressBar({ value, label, tone = 'primary', height = 10 }: ProgressBarProps) {
  const { colors, radius } = useTheme();
  const reduceMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, value));
  const width = useSharedValue(reduceMotion ? clamped : 0);

  useEffect(() => {
    width.value = reduceMotion ? clamped : withTiming(clamped, { duration: 600 });
  }, [clamped, reduceMotion, width]);

  const fill = useAnimatedStyle(() => ({ width: `${width.value}%` }));
  const track = tone === 'onBrand' ? 'rgba(255,255,255,0.2)' : colors.surfaceMuted;
  const bar = tone === 'onBrand' ? colors.accent : colors.primary;

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped) }}
      style={{ height, borderRadius: radius.pill, backgroundColor: track, overflow: 'hidden' }}
    >
      <Animated.View style={[{ height, borderRadius: radius.pill, backgroundColor: bar }, fill]} />
    </View>
  );
}
