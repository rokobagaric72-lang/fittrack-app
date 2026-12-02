import { areaColors, MIN_TOUCH_TARGET, onArea, type Area } from '@newhere/config';
import { Check, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import Animated, { useReducedMotion, ZoomIn } from 'react-native-reanimated';
import { haptics } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { AreaIcon } from '../illustrations';
import { PressScale } from './PressScale';
import { Text } from './Text';

interface ChoiceCardProps {
  label: string;
  description?: string;
  area: Area;
  icon: LucideIcon;
  selected: boolean;
  onPress: () => void;
  multi?: boolean;
  testID?: string;
}

/** Large, colourful answer card: own colour + icon; fills with its colour when selected. */
export function ChoiceCard({ label, description, area, icon, selected, onPress, multi, testID }: ChoiceCardProps) {
  const { colors, radius, spacing } = useTheme();
  const reduce = useReducedMotion();
  return (
    <PressScale
      testID={testID}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={multi ? { checked: selected } : { selected }}
      accessibilityLabel={description ? `${label}. ${description}` : label}
      style={{
        minHeight: MIN_TOUCH_TARGET + 20,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.md,
        paddingRight: spacing.lg,
        borderRadius: radius.lg,
        borderWidth: 2,
        borderColor: selected ? onArea : colors.border,
        backgroundColor: selected ? areaColors[area] : colors.surface,
      }}
    >
      <AreaIcon area={area} icon={icon} size={48} onColor={selected} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="cardTitle" tone={selected ? 'onArea' : 'default'}>
          {label}
        </Text>
        {description ? (
          <Text variant="caption" tone={selected ? 'onAreaSecondary' : 'secondary'}>
            {description}
          </Text>
        ) : null}
      </View>
      <View
        style={{
          width: 28,
          height: 28,
          borderRadius: multi ? 9 : 14,
          borderWidth: 2,
          borderColor: selected ? onArea : colors.border,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: selected ? onArea : 'transparent',
        }}
      >
        {selected ? (
          <Animated.View entering={reduce ? undefined : ZoomIn.springify().damping(12)}>
            <Check size={16} color={areaColors[area]} strokeWidth={3.5} />
          </Animated.View>
        ) : null}
      </View>
    </PressScale>
  );
}
