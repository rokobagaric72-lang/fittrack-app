import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** Thin wrapper: haptics are a no-op on web and never throw. */
const enabled = Platform.OS === 'ios' || Platform.OS === 'android';

export const haptics = {
  tap: () => enabled && void Haptics.selectionAsync().catch(() => undefined),
  light: () => enabled && void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined),
  success: () => enabled && void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined),
  warning: () => enabled && void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined),
};
