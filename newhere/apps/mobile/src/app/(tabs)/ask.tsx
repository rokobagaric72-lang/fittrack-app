import { router } from 'expo-router';
import { CheckCircle2, MessageCircle, Search } from 'lucide-react-native';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Badge, Button, Card, Screen, Text } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';

/** Phase 2 feature – clearly marked as planned, no simulated answers. */
export default function Ask() {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  return (
    <Screen testID="ask-screen">
      <Text variant="title" accessibilityRole="header">
        {t('ask.title')}
      </Text>
      <Card tone="muted" style={{ gap: spacing.md, alignItems: 'flex-start' }}>
        <MessageCircle size={32} color={colors.primary} />
        <Badge label={t('common.planned')} tone="info" />
        <Text variant="heading">{t('ask.plannedTitle')}</Text>
        <Text tone="secondary">{t('ask.plannedBody')}</Text>
        <Button label={t('ask.searchGuides')} icon={Search} onPress={() => router.push('/explore')} />
      </Card>
      <Text variant="heading">{t('ask.principles')}</Text>
      {(['p1', 'p2', 'p3'] as const).map((k) => (
        <View key={k} style={{ flexDirection: 'row', gap: spacing.sm }}>
          <CheckCircle2 size={20} color={colors.primary} />
          <Text style={{ flex: 1 }}>{t(`ask.${k}`)}</Text>
        </View>
      ))}
    </Screen>
  );
}
