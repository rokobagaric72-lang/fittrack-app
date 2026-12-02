import { BRAND, palette } from '@newhere/config';
import { Text, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

/** Lowercase wordmark "newhere." – the dot is always Electric Lime (on light: Midnight ring for contrast). */
export function Wordmark({ size = 40, onDark = true }: { size?: number; onDark?: boolean }) {
  const { colors } = useTheme();
  const name = BRAND.wordmark.replace(/\.$/, '');
  const dot = size * 0.24;
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={BRAND.wordmark}
      style={{ flexDirection: 'row', alignItems: 'flex-end' }}
    >
      <Text
        maxFontSizeMultiplier={1.3}
        style={{
          fontFamily: 'PlusJakartaSans_800ExtraBold',
          fontSize: size,
          lineHeight: size * 1.15,
          letterSpacing: -size * 0.045,
          color: onDark ? colors.onBrandSurface : colors.text,
        }}
      >
        {name}
      </Text>
      <View
        style={{
          width: dot,
          height: dot,
          borderRadius: dot / 2,
          backgroundColor: palette.electricLime,
          marginLeft: size * 0.04,
          marginBottom: size * 0.2,
          borderWidth: onDark ? 0 : Math.max(1.5, size * 0.04),
          borderColor: palette.midnight,
        }}
      />
    </View>
  );
}
