import { PHRASE_CATEGORIES, PHRASE_CATEGORY_TITLES, PHRASES, phraseTranslation, type PhraseCategory } from '@newhere/domain';
import { MACHINE_TRANSLATED_LOCALES } from '@newhere/i18n';
import * as Speech from 'expo-speech';
import { Volume2 } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Banner, Card, Chip, PressScale, Screen, Text } from '@/components/ui';
import { useLocalized } from '@/hooks/useLocalized';
import { haptics } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';

/** Phrasebook: German sentences + translation, with German text-to-speech (works offline on most devices). */
export default function Phrases() {
  const { t } = useTranslation();
  const { l, locale } = useLocalized();
  const { colors, spacing } = useTheme();
  const [category, setCategory] = useState<PhraseCategory>('authority');
  const phrases = PHRASES.filter((p) => p.category === category);

  const speak = (text: string) => {
    haptics.light();
    void Speech.stop();
    Speech.speak(text, { language: 'de-DE', rate: 0.85 });
  };

  return (
    <Screen edges={[]} testID="phrases-screen">
      <Text tone="secondary">{t('phrases.intro')}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {PHRASE_CATEGORIES.map((c) => (
          <Chip
            key={c}
            label={l(PHRASE_CATEGORY_TITLES[c])}
            selected={category === c}
            onPress={() => setCategory(c)}
            testID={`phrase-category-${c}`}
          />
        ))}
      </ScrollView>
      {phrases.map((p) => {
        const translation = phraseTranslation(p, locale);
        return (
          <Card key={p.id} style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}>
            <View style={{ flex: 1, gap: spacing.xs }}>
              <Text variant="cardTitle" style={{ writingDirection: 'ltr' }}>
                {p.german}
              </Text>
              {translation ? (
                <Text tone="secondary" style={{ writingDirection: locale === 'ar' ? 'rtl' : 'auto' }}>
                  {translation}
                </Text>
              ) : null}
            </View>
            <PressScale
              accessibilityRole="button"
              accessibilityLabel={t('phrases.listenTo', { phrase: p.german })}
              onPress={() => speak(p.german)}
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                backgroundColor: colors.surfaceMuted,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Volume2 size={22} color={colors.text} />
            </PressScale>
          </Card>
        );
      })}
      {MACHINE_TRANSLATED_LOCALES.includes(locale) ? <Banner tone="warning" text={t('phrases.machineNote')} /> : null}
    </Screen>
  );
}
