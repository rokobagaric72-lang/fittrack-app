import { areaColors, onArea, palette, type Area } from '@newhere/config';
import type { LucideIcon } from 'lucide-react-native';
import { useEffect } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { Text } from '../ui/Text';

/** The brand dot – progress indicator, loader and decoration. */
export function BrandDot({
  size = 10,
  color = palette.electricLime,
  style,
}: {
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }, style]} />;
}

/** Four-pointed sparkle star. */
export function Sparkle({ size = 24, color = palette.sunnyYellow }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0 Z" fill={color} />
    </Svg>
  );
}

/** Gentle floating loop (disabled with reduced motion). */
export function Float({
  children,
  delay = 0,
  distance = 6,
  duration = 2400,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  distance?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduce = useReducedMotion();
  const y = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    y.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(-distance, { duration, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
      ),
    );
  }, [reduce, y, delay, distance, duration]);
  const animated = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

const BLOBS = [
  'M44.6,-58.3C56.9,-50.6,65.1,-36.3,69.7,-20.9C74.3,-5.5,75.3,11,69.6,24.9C63.9,38.8,51.5,50.1,37.6,58.7C23.7,67.3,8.3,73.2,-7.6,72.9C-23.5,72.6,-39.9,66.1,-52.6,55C-65.3,43.9,-74.3,28.2,-76.1,11.7C-77.9,-4.8,-72.5,-22.1,-62.2,-35.2C-51.9,-48.3,-36.7,-57.2,-21.5,-63.6C-6.3,-70,8.9,-73.9,22.8,-70.3C36.7,-66.7,32.3,-66,44.6,-58.3Z',
  'M38.9,-50.8C51.6,-45.6,63.7,-35.2,69.1,-21.6C74.5,-8,73.2,8.8,66.3,22.4C59.4,36,46.9,46.4,33.4,55.4C19.9,64.4,5.4,72,-10.3,73.6C-26,75.2,-42.9,70.8,-54.6,60.1C-66.3,49.4,-72.8,32.4,-73.7,15.8C-74.6,-0.8,-69.9,-17,-61.1,-30.1C-52.3,-43.2,-39.4,-53.2,-25.9,-58C-12.4,-62.8,1.7,-62.4,14.6,-59.4C27.5,-56.4,26.2,-56,38.9,-50.8Z',
];

/** Organic blob with an icon – the core spot illustration of each life area. */
export function AreaSpot({
  area,
  icon: Icon,
  size = 64,
  variant = 0,
  onColor,
}: {
  area: Area;
  icon: LucideIcon;
  size?: number;
  variant?: 0 | 1;
  onColor?: boolean;
}) {
  const fill = onColor ? 'rgba(255,255,255,0.55)' : areaColors[area];
  return (
    <View
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={size} height={size} viewBox="-80 -80 160 160" style={{ position: 'absolute', left: 0, top: 0, zIndex: 0 }}>
        <Path d={BLOBS[variant]} fill={fill} />
      </Svg>
      <View style={{ zIndex: 1 }}>
        <Icon size={size * 0.42} color={onArea} strokeWidth={2} />
      </View>
    </View>
  );
}

/** Small rounded icon chip used on cards. */
export function AreaIcon({ area, icon: Icon, size = 44, onColor }: { area: Area; icon: LucideIcon; size?: number; onColor?: boolean }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.36,
        backgroundColor: onColor ? 'rgba(255,255,255,0.6)' : areaColors[area],
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon size={size * 0.5} color={onArea} strokeWidth={2} />
    </View>
  );
}

const GREETINGS: { text: string; color: string; pos: ViewStyle; delay: number }[] = [
  { text: 'Hello!', color: palette.electricLime, pos: { left: '2%', top: '24%' }, delay: 0 },
  { text: 'Hallo!', color: palette.sunsetPeach, pos: { right: '0%', top: '58%' }, delay: 500 },
  { text: 'Merhaba!', color: palette.freshMint, pos: { right: '2%', top: '12%' }, delay: 900 },
  { text: 'مرحبا', color: palette.softPink, pos: { left: '6%', bottom: '4%' }, delay: 1300 },
  { text: 'Привіт!', color: palette.skyBlue, pos: { left: '34%', bottom: '-4%' }, delay: 300 },
  { text: '你好!', color: palette.sunnyYellow, pos: { left: '-2%', top: '-2%' }, delay: 700 },
];

/** Illustrated globe with floating multilingual greetings. */
export function GlobeHero({ size = 260 }: { size?: number }) {
  return (
    <View
      style={{ width: size * 1.25, height: size, alignSelf: 'center' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={{ position: 'absolute', left: size * 0.2, top: size * 0.08 }}>
        <Svg width={size * 0.85} height={size * 0.85} viewBox="0 0 200 200">
          <Ellipse
            cx="100"
            cy="100"
            rx="96"
            ry="40"
            fill="none"
            stroke={palette.electricLime}
            strokeWidth="3"
            strokeDasharray="2 10"
            strokeLinecap="round"
            transform="rotate(-18 100 100)"
          />
          <Circle cx="100" cy="100" r="70" fill={palette.digitalLavender} />
          <G stroke={palette.midnight} strokeWidth="3.5" fill="none" strokeLinecap="round">
            <Circle cx="100" cy="100" r="70" />
            <Ellipse cx="100" cy="100" rx="30" ry="70" />
            <Path d="M30 100 H170" />
            <Path d="M40 66 C70 76 130 76 160 66" />
            <Path d="M40 134 C70 124 130 124 160 134" />
          </G>
          <Circle cx="168" cy="58" r="9" fill={palette.electricLime} stroke={palette.midnight} strokeWidth="3" />
        </Svg>
      </View>
      <View style={{ position: 'absolute', left: size * 0.5, top: -size * 0.04 }}>
        <Float delay={200} distance={5}>
          <Sparkle size={30} />
        </Float>
      </View>
      <View style={{ position: 'absolute', left: size * 0.16, bottom: size * 0.16 }}>
        <BrandDot size={16} color={palette.freshMint} />
      </View>
      {GREETINGS.map((g) => (
        <Float key={g.text} delay={g.delay} style={{ position: 'absolute', ...g.pos }}>
          <View
            style={{
              backgroundColor: g.color,
              borderRadius: 999,
              paddingHorizontal: 14,
              paddingVertical: 7,
              transform: [{ rotate: g.delay % 2 ? '6deg' : '-6deg' }],
            }}
          >
            <Text variant="label" tone="onArea" style={{ fontFamily: 'PlusJakartaSans_700Bold' }}>
              {g.text}
            </Text>
          </View>
        </Float>
      ))}
    </View>
  );
}

/** Curvy route with milestone nodes: done (filled lime), current (ring), upcoming (outline). */
export function RouteLine({
  width = 160,
  height = 60,
  total = 5,
  done = 2,
  stroke = palette.midnight,
}: {
  width?: number;
  height?: number;
  total?: number;
  done?: number;
  stroke?: string;
}) {
  const points = Array.from({ length: total }, (_, i) => {
    const x = 10 + (i * (width - 20)) / Math.max(1, total - 1);
    const y = height / 2 + (i % 2 === 0 ? -height * 0.22 : height * 0.22);
    return { x, y };
  });
  const d = points.reduce((acc, p, i) => {
    if (i === 0) return `M${p.x},${p.y}`;
    const prev = points[i - 1]!;
    const cx = (prev.x + p.x) / 2;
    return `${acc} C${cx},${prev.y} ${cx},${p.y} ${p.x},${p.y}`;
  }, '');
  return (
    <Svg width={width} height={height} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d={d} stroke={stroke} strokeWidth={3} fill="none" strokeDasharray="1 8" strokeLinecap="round" />
      {points.map((p, i) => (
        <Circle
          key={i}
          cx={p.x}
          cy={p.y}
          r={i === done ? 8 : 6}
          fill={i < done ? stroke : i === done ? palette.cloudWhite : 'transparent'}
          stroke={stroke}
          strokeWidth={i === done ? 4 : 2.5}
        />
      ))}
    </Svg>
  );
}

export type OrbState = 'idle' | 'thinking' | 'error';

/** Abstract AI orb – lavender, mint and lime layers that breathe and rotate. */
export function AiOrb({ size = 120, state = 'idle' }: { size?: number; state?: OrbState }) {
  const reduce = useReducedMotion();
  const rotation = useSharedValue(0);
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (reduce) return;
    const speed = state === 'thinking' ? 2500 : 9000;
    rotation.value = 0;
    rotation.value = withRepeat(withTiming(360, { duration: speed, easing: Easing.linear }), -1);
    pulse.value = withRepeat(withSequence(withTiming(1.06, { duration: 1600 }), withTiming(1, { duration: 1600 })), -1);
  }, [reduce, state, rotation, pulse]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.value}deg` }, { scale: pulse.value }] }));
  const err = state === 'error';
  return (
    <Animated.View
      style={[{ width: size, height: size }, spin]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Circle cx="50" cy="50" r="44" fill={err ? palette.softPink : palette.digitalLavender} />
        <Circle cx="38" cy="40" r="26" fill={palette.freshMint} opacity={0.85} />
        <Circle cx="62" cy="60" r="20" fill={err ? palette.sunsetPeach : palette.electricLime} opacity={0.9} />
        <Circle cx="56" cy="34" r="8" fill="#FFFFFF" opacity={0.75} />
      </Svg>
    </Animated.View>
  );
}

export const areaColor = (area: Area) => areaColors[area];
