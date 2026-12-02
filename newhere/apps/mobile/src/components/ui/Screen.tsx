import type { PropsWithChildren, ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';

interface ScreenProps extends PropsWithChildren {
  scroll?: boolean;
  edges?: Edge[];
  footer?: ReactNode;
  contentStyle?: ScrollViewProps['contentContainerStyle'];
  brand?: boolean;
  testID?: string;
}

/** Page container: safe areas, background, keyboard handling and an optional sticky footer. */
export function Screen({ children, scroll = true, edges = ['top'], footer, contentStyle, brand, testID }: ScreenProps) {
  const { colors, spacing } = useTheme();
  const background = brand ? colors.brandSurface : colors.background;
  const padding = { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl };

  return (
    <SafeAreaView edges={edges} style={[styles.flex, { backgroundColor: background }]} testID={testID}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView contentContainerStyle={[padding, contentStyle]} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.flex, padding, contentStyle as object]}>{children}</View>
        )}
        {footer ? <View style={{ padding: spacing.lg, paddingTop: spacing.sm, gap: spacing.sm }}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });
