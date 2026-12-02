import { AlertTriangle, Info, RefreshCw, type LucideIcon } from 'lucide-react-native';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { Button } from './Button';
import { Card } from './Card';
import { Text } from './Text';

export function Banner({ tone = 'info', text, icon }: { tone?: 'info' | 'warning' | 'error'; text: string; icon?: LucideIcon }) {
  const { colors, spacing } = useTheme();
  const Icon = icon ?? (tone === 'info' ? Info : AlertTriangle);
  const fg = tone === 'info' ? colors.info : tone === 'warning' ? colors.warningText : colors.errorText;
  return (
    <Card
      tone={tone}
      style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', padding: spacing.md }}
      accessibilityRole="text"
    >
      <Icon size={18} color={fg} style={{ marginTop: 2 }} />
      <Text variant="caption" style={{ flex: 1, color: fg }}>
        {text}
      </Text>
    </Card>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: LucideIcon;
  title: string;
  body?: string;
  action?: { label: string; onPress: () => void };
}) {
  const { colors, spacing } = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl }}>
      <Icon size={40} color={colors.textSecondary} />
      <Text variant="heading" center>
        {title}
      </Text>
      {body ? (
        <Text tone="secondary" center>
          {body}
        </Text>
      ) : null}
      {action ? <Button label={action.label} onPress={action.onPress} fullWidth={false} /> : null}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  return (
    <Card tone="error" style={{ gap: spacing.sm }}>
      <Text tone="error" accessibilityRole="alert">
        {message ?? t('errors.generic')}
      </Text>
      {onRetry ? (
        <Button label={t('common.retry')} icon={RefreshCw} variant="secondary" onPress={onRetry} fullWidth={false} compact />
      ) : null}
    </Card>
  );
}

/** Pulsing placeholder while content loads (static when reduced motion is on). */
export function Skeleton({ height = 16, width = '100%' }: { height?: number; width?: number | `${number}%` }) {
  const { colors, radius } = useTheme();
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (!reduceMotion) opacity.value = withRepeat(withTiming(0.4, { duration: 700 }), -1, true);
  }, [reduceMotion, opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={[{ height, width, borderRadius: radius.sm, backgroundColor: colors.surfaceMuted }, style]}
    />
  );
}

export function SectionHeader({ title, action }: { title: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Text variant="heading" accessibilityRole="header">
        {title}
      </Text>
      {action ? <Button label={action.label} variant="ghost" onPress={action.onPress} fullWidth={false} compact /> : null}
    </View>
  );
}
