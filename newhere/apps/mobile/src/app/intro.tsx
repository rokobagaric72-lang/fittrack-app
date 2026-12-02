import { areaColors, type Area } from '@newhere/config';
import { router } from 'expo-router';
import { ArrowRight, Compass, Landmark, ListChecks, Sprout, type LucideIcon } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { FlatList, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { AreaSpot, Float, Sparkle } from '@/components/illustrations';
import { Button, Text } from '@/components/ui';
import { useAppStore } from '@/store/appStore';
import { useTheme } from '@/theme/ThemeProvider';

const SLIDES: { key: string; icon: LucideIcon; area: Area }[] = [
  { key: 'slide1', icon: Compass, area: 'journey' },
  { key: 'slide2', icon: ListChecks, area: 'ai' },
  { key: 'slide3', icon: Landmark, area: 'bureaucracy' },
  { key: 'slide4', icon: Sprout, area: 'work' },
];

function Dot({ active }: { active: boolean }) {
  const { colors } = useTheme();
  const style = useAnimatedStyle(() => ({ width: withSpring(active ? 28 : 8, { duration: 250 }) }));
  return <Animated.View style={[{ height: 8, borderRadius: 4, backgroundColor: active ? colors.text : colors.border }, style]} />;
}

/** Short, skippable onboarding carousel with a colourful illustration per slide. */
export default function Intro() {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const list = useRef<FlatList<(typeof SLIDES)[number]>>(null);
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
        style={{ flex: 1 }}
        keyExtractor={(s) => s.key}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item, index: i }) => (
          <View
            style={{ width, paddingHorizontal: spacing.xl, gap: spacing.xl, justifyContent: 'center' }}
            accessible
            accessibilityLabel={`${t(`intro.${item.key}Title`)} ${t(`intro.${item.key}Body`)}`}
            accessibilityHint={t('intro.progress', { current: i + 1, total: SLIDES.length })}
          >
            <View
              style={{
                height: 300,
                borderRadius: radius.hero,
                backgroundColor: areaColors[item.area],
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  position: 'absolute',
                  width: 260,
                  height: 260,
                  borderRadius: 130,
                  backgroundColor: 'rgba(255,255,255,0.35)',
                  right: -70,
                  top: -90,
                }}
              />
              <View style={{ position: 'absolute', left: 30, top: 34 }}>
                <Float distance={6}>
                  <Sparkle size={30} color="#FFFFFF" />
                </Float>
              </View>
              <View style={{ position: 'absolute', right: 40, bottom: 34 }}>
                <Float delay={600} distance={5}>
                  <Sparkle size={22} color={colors.brandSurface} />
                </Float>
              </View>
              <Float distance={8} duration={2800}>
                <AreaSpot area={item.area} icon={item.icon} size={180} variant={(i % 2) as 0 | 1} onColor />
              </Float>
            </View>
            <View style={{ gap: spacing.sm }}>
              <Text variant="display">{t(`intro.${item.key}Title`)}</Text>
              <Text tone="secondary" style={{ fontSize: 17, lineHeight: 25 }}>
                {t(`intro.${item.key}Body`)}
              </Text>
            </View>
          </View>
        )}
      />
      <View style={{ padding: spacing.lg, gap: spacing.lg }}>
        <View
          style={{ flexDirection: 'row', gap: spacing.xs, justifyContent: 'center' }}
          accessibilityLabel={t('intro.progress', { current: index + 1, total: SLIDES.length })}
        >
          {SLIDES.map((s, i) => (
            <Dot key={s.key} active={i === index} />
          ))}
        </View>
        <Button
          label={index === SLIDES.length - 1 ? t('intro.start') : t('intro.next')}
          iconRight={ArrowRight}
          onPress={next}
          testID="intro-next"
        />
      </View>
    </SafeAreaView>
  );
}
