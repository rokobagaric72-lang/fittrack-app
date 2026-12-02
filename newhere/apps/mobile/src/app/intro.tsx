import { router } from 'expo-router';
import { Compass, Landmark, ListChecks, Sprout, type LucideIcon } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { FlatList, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Button, Text } from '@/components/ui';
import { useAppStore } from '@/store/appStore';
import { useTheme } from '@/theme/ThemeProvider';

const SLIDES: { key: string; icon: LucideIcon }[] = [
  { key: 'slide1', icon: Compass },
  { key: 'slide2', icon: ListChecks },
  { key: 'slide3', icon: Landmark },
  { key: 'slide4', icon: Sprout },
];

/** Short, skippable onboarding carousel. */
export default function Intro() {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const list = useRef<FlatList>(null);
  const completeIntro = useAppStore((s) => s.completeIntro);
  const sessionMode = useAppStore((s) => s.sessionMode);
  const setSessionMode = useAppStore((s) => s.setSessionMode);

  const finish = () => {
    completeIntro();
    if (!sessionMode) setSessionMode('guest');
    router.replace('/onboarding');
  };
  const next = () => (index < SLIDES.length - 1 ? list.current?.scrollToIndex({ index: index + 1 }) : finish());
  const onViewable = useRef(({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
    const first = viewableItems[0];
    if (first?.index != null) setIndex(first.index);
  }).current;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} testID="intro-screen">
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: spacing.lg }}>
        <Button label={t('common.skip')} variant="ghost" compact fullWidth={false} onPress={finish} testID="intro-skip" />
      </View>
      <FlatList
        ref={list}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(s) => s.key}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item, index: i }) => (
          <View
            style={{ width, padding: spacing.xl, justifyContent: 'center', gap: spacing.lg }}
            accessible
            accessibilityLabel={`${t(`intro.${item.key}Title`)} ${t(`intro.${item.key}Body`)}`}
            accessibilityHint={t('intro.progress', { current: i + 1, total: SLIDES.length })}
          >
            <View
              style={{
                width: 96,
                height: 96,
                borderRadius: 48,
                backgroundColor: colors.infoSurface,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <item.icon size={44} color={colors.primary} />
            </View>
            <Text variant="display">{t(`intro.${item.key}Title`)}</Text>
            <Text tone="secondary">{t(`intro.${item.key}Body`)}</Text>
          </View>
        )}
      />
      <View style={{ padding: spacing.lg, gap: spacing.lg }}>
        <View
          style={{ flexDirection: 'row', gap: spacing.xs, justifyContent: 'center' }}
          accessibilityLabel={t('intro.progress', { current: index + 1, total: SLIDES.length })}
        >
          {SLIDES.map((s, i) => (
            <View
              key={s.key}
              style={{
                height: 8,
                width: i === index ? 24 : 8,
                borderRadius: 4,
                backgroundColor: i === index ? colors.primary : colors.border,
              }}
            />
          ))}
        </View>
        <Button label={index === SLIDES.length - 1 ? t('intro.start') : t('intro.next')} onPress={next} testID="intro-next" />
      </View>
    </SafeAreaView>
  );
}
