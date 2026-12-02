import type { TaskStatus } from '@newhere/domain';
import { CheckCircle2, Circle, CircleDashed, CircleSlash, Clock, FileClock, HelpCircle, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

type Tone = 'neutral' | 'info' | 'warning' | 'error' | 'success';

export function Badge({ label, tone = 'neutral', icon: Icon }: { label: string; tone?: Tone; icon?: LucideIcon }) {
  const { colors, radius, spacing } = useTheme();
  const map = {
    neutral: { bg: colors.surfaceMuted, fg: colors.textSecondary },
    info: { bg: colors.infoSurface, fg: colors.info },
    warning: { bg: colors.warningSurface, fg: colors.warningText },
    error: { bg: colors.errorSurface, fg: colors.errorText },
    success: { bg: colors.successSurface, fg: colors.successText },
  }[tone];
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        alignSelf: 'flex-start',
        backgroundColor: map.bg,
        borderRadius: radius.pill,
        paddingHorizontal: spacing.sm,
        paddingVertical: 3,
      }}
    >
      {Icon ? <Icon size={14} color={map.fg} /> : null}
      <Text variant="caption" style={{ color: map.fg, fontFamily: 'Inter_500Medium' }}>
        {label}
      </Text>
    </View>
  );
}

const STATUS_ICON: Record<TaskStatus, { icon: LucideIcon; tone: Tone }> = {
  not_started: { icon: Circle, tone: 'neutral' },
  in_progress: { icon: CircleDashed, tone: 'info' },
  waiting_appointment: { icon: Clock, tone: 'warning' },
  waiting_documents: { icon: FileClock, tone: 'warning' },
  completed: { icon: CheckCircle2, tone: 'success' },
  not_applicable: { icon: CircleSlash, tone: 'neutral' },
  needs_verification: { icon: HelpCircle, tone: 'warning' },
};

/** Status is always conveyed by icon + text, never by colour alone. */
export function StatusPill({ status }: { status: TaskStatus }) {
  const { t } = useTranslation();
  const { icon, tone } = STATUS_ICON[status];
  return <Badge label={t(`status.${status}`)} tone={tone} icon={icon} />;
}

export function statusIcon(status: TaskStatus) {
  return STATUS_ICON[status];
}

export function Chip({ label, selected, onPress, testID }: { label: string; selected: boolean; onPress: () => void; testID?: string }) {
  const { colors, radius, spacing } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      testID={testID}
      style={{
        minHeight: 40,
        justifyContent: 'center',
        paddingHorizontal: spacing.md,
        borderRadius: radius.pill,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? colors.primary : colors.border,
        backgroundColor: selected ? colors.infoSurface : colors.surface,
      }}
    >
      <Text variant="label" style={{ color: selected ? colors.primary : colors.text }}>
        {label}
      </Text>
    </Pressable>
  );
}
