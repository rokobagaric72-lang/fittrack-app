import { Phone } from 'lucide-react-native';
import { Linking, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Banner, Button, Card, Screen, Text } from '@/components/ui';
import { useTheme } from '@/theme/ThemeProvider';

const NUMBERS = [
  { number: '112', key: 'n112', tone: 'error' as const },
  { number: '110', key: 'n110', tone: 'warning' as const },
  { number: '116117', key: 'n116117', tone: 'info' as const },
];

/** Works offline and without login – all content is bundled. */
export default function Emergency() {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  return (
    <Screen edges={[]} testID="emergency-screen">
      <Text tone="secondary">{t('emergency.subtitle')}</Text>
      {NUMBERS.map(({ number, key, tone }) => (
        <Card key={number} tone={tone} style={{ gap: spacing.sm }}>
          <View accessible accessibilityLabel={`${number}. ${t(`emergency.${key}`)}`}>
            <Text variant="display">{number}</Text>
            <Text variant="bodyStrong">{t(`emergency.${key}`)}</Text>
          </View>
          <Button
            label={t('emergency.call', { number })}
            icon={Phone}
            variant="secondary"
            onPress={() => void Linking.openURL(`tel:${number}`)}
          />
        </Card>
      ))}
      <Banner text={t('emergency.offlineNote')} />
    </Screen>
  );
}
