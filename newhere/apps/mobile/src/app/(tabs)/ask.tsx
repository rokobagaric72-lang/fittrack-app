import { palette, type Area } from '@newhere/config';
import { router } from 'expo-router';
import { ArrowRight, ArrowUp, FileText, Languages, Mail, UsersRound, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { AiOrb, AreaIcon } from '@/components/illustrations';
import { Badge, Chip, PressableCard, PressScale, Screen, Text } from '@/components/ui';
import { haptics } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';

/** Suggested questions mapped to real guide searches (no simulated AI answers). */
const SUGGESTIONS = [
  { key: 's1', query: 'Anmeldung' },
  { key: 's2', query: 'Wohnung' },
  { key: 's3', query: 'Immatrikulation' },
  { key: 's4', query: 'Gesundheitssystem' },
] as const;

const TOOLS: { key: string; href: string; area: Area; icon: LucideIcon; testID: string }[] = [
  { key: 'letter', href: '/letters', area: 'bureaucracy', icon: Mail, testID: 'hub-letters' },
  { key: 'phrases', href: '/phrases', area: 'education', icon: Languages, testID: 'hub-phrases' },
  { key: 'help', href: '/find-help', area: 'community', icon: UsersRound, testID: 'hub-help' },
  { key: 'documents', href: '/documents', area: 'housing', icon: FileText, testID: 'hub-documents' },
];

/**
 * Help hub: ask (searches verified guides until AI ships), letter helper, phrasebook,
 * human counselling and document expiry tracking.
 */
export default function HelpHub() {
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
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ padding: spacing.sm, borderRadius: radius.xl, backgroundColor: colors.surfaceMuted }}>
          <AiOrb size={64} state={thinking ? 'thinking' : 'idle'} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="display" accessibilityRole="header">
            {t('hub.title')}
          </Text>
        </View>
      </View>
      <Text tone="secondary" style={{ fontSize: 17 }}>
        {t('hub.subtitle')}
      </Text>

      <View style={{ gap: spacing.sm }}>
        <Text variant="heading">{t('hub.askTitle')}</Text>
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
            accessibilityHint={t('hub.aiSoon')}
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
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {SUGGESTIONS.map((s) => (
            <Chip
              key={s.key}
              label={t(`ask.${s.key}`)}
              selected={false}
              onPress={() => search(s.query)}
              testID={`ask-suggestion-${s.key}`}
            />
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}>
          <Badge label={`${t('ask.title')} · ${t('common.planned')}`} tone="info" />
        </View>
        <Text variant="caption" tone="secondary">
          {t('hub.aiSoon')}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
        {TOOLS.map((tool, i) => (
          <Animated.View
            key={tool.key}
            entering={reduce ? undefined : FadeInDown.delay(i * 70).duration(320)}
            style={{ width: '47%', flexGrow: 1 }}
          >
            <PressableCard
              tone={tool.area}
              size="lg"
              testID={tool.testID}
              onPress={() => router.push(tool.href)}
              style={{ minHeight: 168, gap: spacing.sm }}
            >
              <AreaIcon area={tool.area} icon={tool.icon} size={44} onColor />
              <Text variant="cardTitle" tone="onArea">
                {t(`hub.${tool.key}Title`)}
              </Text>
              <Text variant="caption" tone="onAreaSecondary">
                {t(`hub.${tool.key}Body`)}
              </Text>
              <ArrowRight size={18} color={palette.midnight} style={{ marginTop: 'auto' }} />
            </PressableCard>
          </Animated.View>
        ))}
      </View>
    </Screen>
  );
}
