import { MIN_TOUCH_TARGET } from '@newhere/config';
import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View, type PressableProps } from 'react-native';
import { haptics } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { PressScale } from './PressScale';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger' | 'onBrand' | 'ghostOnBrand' | 'outlineOnBrand';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  variant?: ButtonVariant;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  loading?: boolean;
  fullWidth?: boolean;
  compact?: boolean;
}

/** Pill button with spring press feedback and light haptics. */
export function Button({
  label,
  variant = 'primary',
  icon: Icon,
  iconRight: IconRight,
  loading,
  disabled,
  fullWidth = true,
  compact,
  onPress,
  ...rest
}: ButtonProps) {
  const { colors, radius, spacing } = useTheme();
  const palette = {
    primary: { bg: colors.primary, fg: colors.onPrimary, border: colors.primary },
    accent: { bg: colors.accent, fg: colors.onAccent, border: colors.accent },
    secondary: { bg: colors.surface, fg: colors.text, border: colors.border },
    ghost: { bg: 'transparent', fg: colors.link, border: 'transparent' },
    danger: { bg: colors.errorSurface, fg: colors.errorText, border: colors.errorSurface },
    onBrand: { bg: colors.accent, fg: colors.onAccent, border: colors.accent },
    ghostOnBrand: { bg: 'transparent', fg: colors.accent, border: 'transparent' },
    outlineOnBrand: { bg: 'transparent', fg: colors.onBrandSurface, border: 'rgba(255,255,255,0.35)' },
  }[variant];
  const isDisabled = disabled || loading;

  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      hitSlop={compact ? 8 : 0}
      onPress={(e) => {
        haptics.tap();
        onPress?.(e);
      }}
      style={[
        styles.base,
        {
          minHeight: compact ? 42 : MIN_TOUCH_TARGET + 8,
          backgroundColor: palette.bg,
          borderColor: palette.border,
          borderRadius: radius.pill,
          paddingHorizontal: compact ? spacing.lg : spacing.xl,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          opacity: isDisabled ? 0.5 : 1,
        },
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <View style={styles.row}>
          {Icon ? <Icon size={20} color={palette.fg} strokeWidth={2.2} /> : null}
          <Text variant="bodyStrong" style={{ color: palette.fg }} numberOfLines={2}>
            {label}
          </Text>
          {IconRight ? <IconRight size={20} color={palette.fg} strokeWidth={2.2} /> : null}
        </View>
      )}
    </PressScale>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
