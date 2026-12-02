import type { typography } from '@newhere/config';
import { Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

export type TextVariant = keyof typeof typography;
export type TextTone = 'default' | 'secondary' | 'primary' | 'onBrand' | 'error' | 'warning' | 'success' | 'onPrimary';

export interface TextProps extends RNTextProps {
  variant?: TextVariant;
  tone?: TextTone;
  center?: boolean;
}

/** Typography primitive. Respects the system font size (capped at 2× to keep layouts usable). */
export function Text({ variant = 'body', tone = 'default', center, style, ...rest }: TextProps) {
  const { colors, typography } = useTheme();
  const color = {
    default: colors.text,
    secondary: colors.textSecondary,
    primary: colors.primary,
    onBrand: colors.onBrandSurface,
    error: colors.errorText,
    warning: colors.warningText,
    success: colors.successText,
    onPrimary: colors.onPrimary,
  }[tone];
  return (
    <RNText
      maxFontSizeMultiplier={2}
      style={[typography[variant], { color, textAlign: center ? 'center' : undefined, writingDirection: 'auto' }, style]}
      {...rest}
    />
  );
}
