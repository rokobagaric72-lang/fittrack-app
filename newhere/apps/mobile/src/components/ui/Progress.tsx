import { palette } from '@newhere/config';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '@/theme/ThemeProvider';

interface ProgressBarProps {
  value: number; // 0..100
  label: string;
  tone?: 'primary' | 'onBrand' | 'onArea';
  height?: number;
  /** Shows the brand dot at the end of the bar. */
  dot?: boolean;
}

/** Animated progress bar ending in the brand dot (animation disabled with reduced motion). */
export function ProgressBar({ value, label, tone = 'primary', height = 10, dot = true }: ProgressBarProps) {
  const { colors, radius } = useTheme();
  const reduce = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, value));
  const [trackWidth, setTrackWidth] = useState(0);
  const progress = useSharedValue(reduce ? clamped : 0);

  useEffect(() => {
    progress.value = reduce ? clamped : withTiming(clamped, { duration: 700, easing: Easing.out(Easing.cubic) });
  }, [clamped, reduce, progress]);

  const fill = useAnimatedStyle(() => ({ width: `${progress.value}%` }));
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: (trackWidth * progress.value) / 100 - (height + 6) / 2 }] }));
  const track = tone === 'onBrand' ? 'rgba(255,255,255,0.18)' : tone === 'onArea' ? 'rgba(25,24,45,0.15)' : colors.surfaceMuted;
  const bar = tone === 'onBrand' ? colors.accent : tone === 'onArea' ? palette.midnight : colors.primary;
  const knobColor = tone === 'onArea' ? palette.cloudWhite : palette.electricLime;

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped) }}
      onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
      style={{ height: height + 6, justifyContent: 'center' }}
    >
      <View style={{ height, borderRadius: radius.pill, backgroundColor: track, overflow: 'hidden' }}>
        <Animated.View style={[{ height, borderRadius: radius.pill, backgroundColor: bar }, fill]} />
      </View>
      {dot && trackWidth > 0 ? (
        <Animated.View
          style={[
            {
              position: 'absolute',
              left: 0,
              width: height + 6,
              height: height + 6,
              borderRadius: (height + 6) / 2,
              backgroundColor: knobColor,
              borderWidth: 2.5,
              borderColor: bar,
            },
            knob,
          ]}
        />
      ) : null}
    </View>
  );
}
