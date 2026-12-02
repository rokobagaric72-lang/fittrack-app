import { areaColors, shadows, type Area } from '@newhere/config';
import { View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { PressScale, type PressScaleProps } from './PressScale';

export type CardTone = 'surface' | 'muted' | 'brand' | 'info' | 'warning' | 'error' | 'success' | Area;

interface CardProps extends ViewProps {
  tone?: CardTone;
  padded?: boolean;
  size?: 'md' | 'lg' | 'hero';
  elevated?: boolean;
}

function useCardStyle(tone: CardTone, padded: boolean, size: NonNullable<CardProps['size']>, elevated?: boolean): StyleProp<ViewStyle> {
  const { colors, radius, spacing, scheme } = useTheme();
  const semantic: Record<string, string> = {
    surface: colors.surface,
    muted: colors.surfaceMuted,
    brand: colors.brandSurface,
    info: colors.infoSurface,
    warning: colors.warningSurface,
    error: colors.errorSurface,
    success: colors.successSurface,
  };
  const bg = semantic[tone] ?? areaColors[tone as Area];
  const r = size === 'hero' ? radius.hero : size === 'lg' ? radius.xl : radius.lg;
  return {
    backgroundColor: bg,
    borderRadius: r,
    padding: padded ? (size === 'md' ? spacing.lg : spacing.xl) : 0,
    borderWidth: tone === 'surface' && scheme === 'light' ? 1 : 0,
    borderColor: colors.border,
    overflow: 'hidden',
    ...(elevated ? { ...shadows.soft, shadowColor: colors.shadow } : {}),
  };
}

export function Card({ tone = 'surface', padded = true, size = 'md', elevated, style, ...rest }: CardProps) {
  const cardStyle = useCardStyle(tone, padded, size, elevated);
  return <View style={[cardStyle, style]} {...rest} />;
}

interface PressableCardProps extends PressScaleProps {
  tone?: CardTone;
  size?: CardProps['size'];
  elevated?: boolean;
  padded?: boolean;
}

export function PressableCard({ tone = 'surface', size = 'md', elevated, padded = true, style, ...rest }: PressableCardProps) {
  const cardStyle = useCardStyle(tone, padded, size, elevated);
  return <PressScale accessibilityRole="button" style={[cardStyle, style]} {...rest} />;
}
