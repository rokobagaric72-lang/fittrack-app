import type { PropsWithChildren } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { Button } from './Button';
import { Text } from './Text';

interface SheetProps extends PropsWithChildren {
  visible: boolean;
  title: string;
  onClose: () => void;
}

/** Bottom sheet built on the platform Modal (slide animation is handled natively). */
export function BottomSheet({ visible, title, onClose, children }: SheetProps) {
  const { colors, radius, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable
        style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={title}
      />
      <View
        accessibilityViewIsModal
        style={{
          marginTop: 'auto',
          maxHeight: '85%',
          backgroundColor: colors.surface,
          borderTopLeftRadius: radius.xl,
          borderTopRightRadius: radius.xl,
          paddingBottom: insets.bottom + spacing.md,
        }}
      >
        <View style={{ alignItems: 'center', paddingTop: spacing.sm }}>
          <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
        </View>
        <Text variant="heading" accessibilityRole="header" style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
          {title}
        </Text>
        <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}>{children}</ScrollView>
      </View>
    </Modal>
  );
}

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ visible, title, message, confirmLabel, destructive, loading, onConfirm, onCancel }: ConfirmDialogProps) {
  const { t } = useTranslation();
  const { colors, radius, spacing } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay, justifyContent: 'center', padding: spacing.xl }]}>
        <View
          accessibilityViewIsModal
          accessibilityRole="alert"
          style={{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.xl, gap: spacing.md }}
        >
          <Text variant="heading">{title}</Text>
          <Text tone="secondary">{message}</Text>
          <Button
            label={confirmLabel}
            variant={destructive ? 'danger' : 'primary'}
            onPress={onConfirm}
            loading={loading}
            testID="confirm-dialog-confirm"
          />
          <Button label={t('common.cancel')} variant="secondary" onPress={onCancel} />
        </View>
      </View>
    </Modal>
  );
}
