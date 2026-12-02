import { palette } from '@newhere/config';
import { router } from 'expo-router';
import { ArrowUp, CheckCircle2, Lock } from 'lucide-react-native';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { AiOrb } from '@/components/illustrations';
import { Badge, Card, Chip, PressScale, Screen, Text } from '@/components/ui';
import { haptics } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';

/** Suggested questions mapped to real guide searches (no simulated AI answers). */
const SUGGESTIONS = [
  { key: 's1', query: 'Anmeldung' },
  { key: 's2', query: 'Wohnung' },
  { key: 's3', query: 'Immatrikulation' },
  { key: 's4', query: 'Gesundheitssystem' },
] as const;

/**
 * NewHere AI – visual identity ready, model integration planned (Phase 2).
 * Until then the input searches verified guides, and this is stated clearly.
 */
export default function Ask() {
  const { t } = useTranslation();
  const { colors, spacing, radius, typography } = useTheme();
  const reduce = useReducedMotion();
  const [text, setText] = useState('');
  const [thinking, setThinking] = useState(false);

  const search = (query: string) => {
    if (!query.trim()) return;
    haptics.light();
    setThinking(true);
    setTimeout(() => setThinking(false), 600);
    router.push(`/explore?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <Screen testID="ask-screen">
      <View style={{ alignItems: 'center', gap: spacing.md, paddingTop: spacing.lg }}>
        <View style={{ padding: spacing.lg, borderRadius: radius.hero, backgroundColor: colors.surfaceMuted }}>
          <AiOrb size={128} state={thinking ? 'thinking' : 'idle'} />
        </View>
        <Badge label={`${t('ask.title')} · ${t('common.planned')}`} tone="info" />
        <Text variant="display" center accessibilityRole="header">
          {t('ask.greeting')}
        </Text>
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          backgroundColor: colors.surface,
          borderRadius: radius.pill,
          borderWidth: 2,
          borderColor: colors.text,
          paddingLeft: spacing.lg,
          paddingRight: 6,
        }}
      >
        <TextInput
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => search(text)}
          placeholder={t('ask.inputPlaceholder')}
          placeholderTextColor={colors.textSecondary}
          accessibilityLabel={t('ask.inputPlaceholder')}
          accessibilityHint={t('ask.searchHint')}
          returnKeyType="search"
          testID="ask-input"
          style={[typography.body, { flex: 1, minHeight: 56, color: colors.text }]}
        />
        <PressScale
          accessibilityRole="button"
          accessibilityLabel={t('ask.submit')}
          onPress={() => search(text)}
          disabled={!text.trim()}
          style={{
            width: 46,
            height: 46,
            borderRadius: 23,
            backgroundColor: palette.digitalLavender,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: text.trim() ? 1 : 0.5,
          }}
        >
          <ArrowUp size={22} color={palette.midnight} strokeWidth={2.5} />
        </PressScale>
      </View>
      <Text variant="caption" tone="secondary" center>
        {t('ask.searchHint')}
      </Text>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {SUGGESTIONS.map((s, i) => (
          <Animated.View key={s.key} entering={reduce ? undefined : FadeInDown.delay(i * 70).duration(300)}>
            <Chip label={t(`ask.${s.key}`)} selected={false} onPress={() => search(s.query)} testID={`ask-suggestion-${s.key}`} />
          </Animated.View>
        ))}
      </View>
      <View
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' }}
        accessible
        accessibilityLabel={`${t('ask.comingSoon')}: ${t('ask.c1')}, ${t('ask.c2')}`}
      >
        <Lock size={14} color={colors.textSecondary} />
        <Text variant="caption" tone="secondary">
          {t('ask.comingSoon')}:
        </Text>
        <Badge label={t('ask.c1')} />
        <Badge label={t('ask.c2')} />
      </View>

      <Card tone="ai" size="lg" style={{ gap: spacing.sm }}>
        <Text variant="cardTitle" tone="onArea">
          {t('ask.principles')}
        </Text>
        {(['p1', 'p2', 'p3'] as const).map((k) => (
          <View key={k} style={{ flexDirection: 'row', gap: spacing.sm }}>
            <CheckCircle2 size={20} color={palette.midnight} />
            <Text tone="onArea" style={{ flex: 1 }}>
              {t(`ask.${k}`)}
            </Text>
          </View>
        ))}
      </Card>
    </Screen>
  );
}
