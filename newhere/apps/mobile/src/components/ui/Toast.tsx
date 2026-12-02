import { CheckCircle2 } from 'lucide-react-native';
import { createContext, useCallback, useContext, useRef, useState, type PropsWithChildren } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

const ToastContext = createContext<(message: string) => void>(() => undefined);

/** Lightweight success confirmations; also announced to screen readers. */
export function ToastProvider({ children }: PropsWithChildren) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { colors, radius, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();

  const show = useCallback((text: string) => {
    setMessage(text);
    AccessibilityInfo.announceForAccessibility(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(null), 2600);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {message ? (
        <Animated.View
          entering={reduceMotion ? undefined : FadeInUp.duration(200)}
          exiting={reduceMotion ? undefined : FadeOutUp.duration(200)}
          pointerEvents="none"
          style={{ position: 'absolute', left: spacing.lg, right: spacing.lg, top: insets.top + spacing.sm }}
        >
          <View
            style={{
              flexDirection: 'row',
              gap: spacing.sm,
              alignItems: 'center',
              backgroundColor: colors.brandSurface,
              borderRadius: radius.md,
              padding: spacing.md,
            }}
          >
            <CheckCircle2 size={20} color={colors.accent} />
            <Text style={{ color: colors.onBrandSurface, flex: 1 }}>{message}</Text>
          </View>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
