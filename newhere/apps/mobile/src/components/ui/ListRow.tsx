import { MIN_TOUCH_TARGET } from '@newhere/config';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { I18nManager, Pressable, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

interface ListRowProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  right?: ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  testID?: string;
  accessibilityHint?: string;
}

export function ListRow({ title, subtitle, icon: Icon, right, onPress, destructive, testID, accessibilityHint }: ListRowProps) {
  const { colors, spacing } = useTheme();
  const content = (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: MIN_TOUCH_TARGET + 8, paddingVertical: spacing.sm }}
    >
      {Icon ? <Icon size={22} color={destructive ? colors.errorText : colors.primary} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong" tone={destructive ? 'error' : 'default'}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="secondary">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ??
        (onPress ? (
          <ChevronRight size={20} color={colors.textSecondary} style={{ transform: [{ scaleX: I18nManager.isRTL ? -1 : 1 }] }} />
        ) : null)}
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
      {content}
    </Pressable>
  );
}

export function Divider() {
  const { colors } = useTheme();
  return <View style={{ height: 1, backgroundColor: colors.border }} />;
}
