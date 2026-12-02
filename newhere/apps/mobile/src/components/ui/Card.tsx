import { Pressable, View, type PressableProps, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

interface CardProps extends ViewProps {
  tone?: 'surface' | 'muted' | 'brand' | 'info' | 'warning' | 'error' | 'success';
  padded?: boolean;
}

function useCardStyle(tone: NonNullable<CardProps['tone']>, padded: boolean): StyleProp<ViewStyle> {
  const { colors, radius, spacing } = useTheme();
  const bg = {
    surface: colors.surface,
    muted: colors.surfaceMuted,
    brand: colors.brandSurface,
    info: colors.infoSurface,
    warning: colors.warningSurface,
    error: colors.errorSurface,
    success: colors.successSurface,
  }[tone];
  return {
    backgroundColor: bg,
    borderRadius: radius.lg,
    padding: padded ? spacing.lg : 0,
    borderWidth: tone === 'surface' ? 1 : 0,
    borderColor: colors.border,
  };
}

export function Card({ tone = 'surface', padded = true, style, ...rest }: CardProps) {
  const cardStyle = useCardStyle(tone, padded);
  return <View style={[cardStyle, style]} {...rest} />;
}

interface PressableCardProps extends Omit<PressableProps, 'style'> {
  tone?: CardProps['tone'];
  style?: StyleProp<ViewStyle>;
}

export function PressableCard({ tone = 'surface', style, ...rest }: PressableCardProps) {
  const cardStyle = useCardStyle(tone, true);
  return <Pressable accessibilityRole="button" style={({ pressed }) => [cardStyle, { opacity: pressed ? 0.85 : 1 }, style]} {...rest} />;
}
