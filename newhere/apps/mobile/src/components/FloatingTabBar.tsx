import { palette, shadows } from '@newhere/config';
import type { Tabs } from 'expo-router';
import { Compass, Home, Map, Sparkles, UserRound, type LucideIcon } from 'lucide-react-native';
import type { ComponentProps } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, withSpring } from 'react-native-reanimated';
import { haptics } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { PressScale } from './ui/PressScale';
import { Text } from './ui/Text';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const ICONS: Record<string, LucideIcon> = { home: Home, journey: Map, ask: Sparkles, explore: Compass, profile: UserRound };

/**
 * Floating, rounded tab bar. It sits in the layout flow (not over content), so it never hides anything.
 * The AI tab is highlighted with a lavender orb; the active tab shows the lime brand dot.
 */
export function FloatingTabBar({ state, descriptors, emitter, navigateToTab, insets }: TabBarProps) {
  const { colors, radius, spacing } = useTheme();
  return (
    <View
      style={{
        paddingHorizontal: spacing.md,
        paddingBottom: Math.max(insets.bottom, spacing.sm),
        paddingTop: spacing.xs,
        backgroundColor: colors.background,
      }}
    >
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: 'row',
          backgroundColor: colors.tabBar,
          borderRadius: radius.pill,
          paddingHorizontal: spacing.xs,
          paddingVertical: spacing.xs,
          borderWidth: 1,
          borderColor: colors.border,
          ...shadows.floating,
          shadowColor: colors.shadow,
        }}
      >
        {state.routes.map((route, index) => {
          const focused = index === state.index;
          const options = descriptors[route.key]?.options ?? {};
          const label = typeof options.title === 'string' ? options.title : route.name;
          const onPress = () => {
            haptics.tap();
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <TabItem
              key={route.key}
              label={label}
              icon={ICONS[route.name] ?? Home}
              focused={focused}
              special={route.name === 'ask'}
              onPress={onPress}
              testID={options.tabBarButtonTestID}
            />
          );
        })}
      </View>
    </View>
  );
}

function TabItem({
  label,
  icon: Icon,
  focused,
  special,
  onPress,
  testID,
}: {
  label: string;
  icon: LucideIcon;
  focused: boolean;
  special: boolean;
  onPress: () => void;
  testID?: string;
}) {
  const { colors, scheme } = useTheme();
  const reduce = useReducedMotion();
  const dot = useAnimatedStyle(() => ({
    opacity: withSpring(focused ? 1 : 0, { duration: reduce ? 0 : 220 }),
    transform: [{ scale: withSpring(focused ? 1 : 0.2, { duration: reduce ? 0 : 220 }) }],
  }));
  const fg = special ? palette.midnight : focused ? colors.text : colors.textSecondary;
  return (
    <PressScale
      testID={testID}
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      pressedScale={0.92}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 56, gap: 2 }}
    >
      <View
        style={{
          width: special ? 44 : 32,
          height: special ? 44 : 32,
          borderRadius: 22,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: special ? palette.digitalLavender : 'transparent',
          borderWidth: special && focused ? 2 : 0,
          borderColor: colors.text,
          marginTop: special ? -4 : 0,
        }}
      >
        <Icon size={special ? 22 : 23} color={fg} strokeWidth={focused ? 2.4 : 1.9} />
      </View>
      <Text
        variant="caption"
        numberOfLines={1}
        style={{
          fontSize: 11,
          lineHeight: 14,
          color: focused ? colors.text : colors.textSecondary,
          fontFamily: focused ? 'Inter_600SemiBold' : 'Inter_500Medium',
        }}
      >
        {label}
      </Text>
      <Animated.View
        style={[{ width: 5, height: 5, borderRadius: 3, backgroundColor: scheme === 'dark' ? colors.accent : palette.midnight }, dot]}
      />
    </PressScale>
  );
}
