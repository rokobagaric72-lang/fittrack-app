import { getSource, HELP_CONTACTS, telUri, type HelpCategory } from '@newhere/domain';
import { router } from 'expo-router';
import { ExternalLink, Phone, PhoneCall } from 'lucide-react-native';
import { Linking, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { openOfficialUrl } from '@/components/SourceList';
import { Banner, Button, Card, Screen, Text } from '@/components/ui';
import { useLocalized } from '@/hooks/useLocalized';
import { useTheme } from '@/theme/ThemeProvider';

const ORDER: HelpCategory[] = ['counselling', 'crisis', 'family'];
const TONE = { counselling: 'bureaucracy', crisis: 'community', family: 'family' } as const;

/** Human help: free counselling and helplines (numbers verified on official sites). */
export default function FindHelp() {
  const { t } = useTranslation();
  const { l, date } = useLocalized();
  const { spacing } = useTheme();
  const checked = getSource('telefonseelsorge')?.lastCheckedAt;

  return (
    <Screen edges={[]} testID="find-help-screen">
      <Text tone="secondary" style={{ fontSize: 17 }}>
        {t('findHelp.intro')}
      </Text>
      <Banner tone="error" icon={PhoneCall} text={t('findHelp.emergencyHint')} />
      {ORDER.map((category) => (
        <View key={category} style={{ gap: spacing.md }}>
          <Text variant="heading" accessibilityRole="header">
            {t(`findHelp.${category}`)}
          </Text>
          {HELP_CONTACTS.filter((c) => c.category === category).map((c) => {
            const source = getSource(c.sourceId);
            return (
              <Card key={c.id} tone={TONE[category]} size="lg" style={{ gap: spacing.sm }} testID={`help-${c.id}`}>
                <Text variant="cardTitle" tone="onArea">
                  {l(c.name)}
                </Text>
                <Text tone="onAreaSecondary">{l(c.description)}</Text>
                {c.phones.map((p) => (
                  <Button
                    key={p.number}
                    label={`${t('findHelp.call', { number: p.number })} · ${l(p.label)}`}
                    icon={Phone}
                    variant="primary"
                    onPress={() => void Linking.openURL(telUri(p.number))}
                  />
                ))}
                {source ? (
                  <Button
                    label={t('findHelp.website')}
                    icon={ExternalLink}
                    variant="secondary"
                    compact
                    fullWidth={false}
                    onPress={() => void openOfficialUrl(source.url)}
                  />
                ) : null}
              </Card>
            );
          })}
        </View>
      ))}
      <Button label={t('emergency.title')} icon={PhoneCall} variant="danger" onPress={() => router.push('/emergency')} />
      {checked ? (
        <Text variant="caption" tone="secondary" center>
          {t('findHelp.verified', { date: date(checked) })}
        </Text>
      ) : null}
    </Screen>
  );
}
