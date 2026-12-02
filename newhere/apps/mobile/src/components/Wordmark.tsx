import { BRAND } from '@newhere/config';
import { Text, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

/** Typographic wordmark "NewHere." – the dot uses the accent colour. Brand text comes from @newhere/config. */
export function Wordmark({ size = 40, onDark = true }: { size?: number; onDark?: boolean }) {
  const { colors } = useTheme();
  const name = BRAND.wordmark.replace(/\.$/, '');
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={BRAND.name}>
      <Text
        maxFontSizeMultiplier={1.4}
        style={{
          fontFamily: 'Inter_700Bold',
          fontSize: size,
          letterSpacing: -size * 0.03,
          color: onDark ? colors.onBrandSurface : colors.text,
        }}
      >
        {name}
        <Text style={{ color: onDark ? colors.accent : colors.primary }}>.</Text>
      </Text>
    </View>
  );
}
