import type { typography } from '@newhere/config';
import { onArea } from '@newhere/config';
import { Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

export type TextVariant = keyof typeof typography;
export type TextTone =
  | 'default'
  | 'secondary'
  | 'primary'
  | 'link'
  | 'onBrand'
  | 'onBrandSecondary'
  | 'onArea'
  | 'onAreaSecondary'
  | 'error'
  | 'warning'
  | 'success'
  | 'onPrimary'
  | 'accent';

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
    primary: colors.text,
    link: colors.link,
    onBrand: colors.onBrandSurface,
    onBrandSecondary: colors.onBrandSecondary,
    onArea,
    onAreaSecondary: '#3A3950',
    error: colors.errorText,
    warning: colors.warningText,
    success: colors.successText,
    onPrimary: colors.onPrimary,
    accent: colors.accent,
  }[tone];
  return (
    <RNText
      maxFontSizeMultiplier={variant === 'hero' || variant === 'number' ? 1.4 : 2}
      style={[typography[variant], { color, textAlign: center ? 'center' : undefined, writingDirection: 'auto' }, style]}
      {...rest}
    />
  );
}
