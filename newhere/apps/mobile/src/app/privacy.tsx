import { CheckCircle2 } from 'lucide-react-native';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Banner, Screen, Text } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';

/** In-app privacy summary. The legally binding privacy policy must be provided by the operator (see docs/PRIVACY.md). */
export default function Privacy() {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  return (
    <Screen edges={[]}>
      <Text>{t('privacy.intro')}</Text>
      {(['p1', 'p2', 'p3', 'p4', 'p5', 'p6'] as const).map((k) => (
        <View key={k} style={{ flexDirection: 'row', gap: spacing.sm }}>
          <CheckCircle2 size={20} color={colors.primary} style={{ marginTop: 2 }} />
          <Text style={{ flex: 1 }}>{t(`privacy.${k}`)}</Text>
        </View>
      ))}
      <Banner tone="warning" text={t('privacy.draftNotice')} />
      <Text variant="caption" tone="secondary">
        {t('common.independence')}
      </Text>
    </Screen>
  );
}
