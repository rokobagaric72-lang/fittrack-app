import { expiryStatus, type ExpiryStatus } from '@newhere/domain';
import { router } from 'expo-router';
import { CalendarClock, FilePlus2, FileText, ShieldCheck } from 'lucide-react-native';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AreaIcon } from '@/components/illustrations';
import { Badge, Button, Card, EmptyState, PressableCard, Screen, Text } from '@/components/ui';
import { useLocalized } from '@/hooks/useLocalized';
import { useToday } from '@/hooks/useToday';
import { useAppStore } from '@/store/appStore';
import { useTheme } from '@/theme/ThemeProvider';

const STATUS_TONE: Record<ExpiryStatus, 'error' | 'warning' | 'success' | 'neutral'> = {
  expired: 'error',
  expiring_soon: 'warning',
  valid: 'success',
  no_expiry: 'neutral',
};
const STATUS_KEY: Record<ExpiryStatus, string> = {
  expired: 'expired',
  expiring_soon: 'expiringSoon',
  valid: 'valid',
  no_expiry: 'noExpiry',
};

export default function Documents() {
  const { t } = useTranslation();
  const { date } = useLocalized();
  const { spacing, colors } = useTheme();
  const today = useToday();
  const documents = useAppStore((s) => s.documents);

  return (
    <Screen
      edges={[]}
      testID="documents-screen"
      footer={<Button label={t('documents.add')} icon={FilePlus2} onPress={() => router.push('/documents/edit')} testID="documents-add" />}
    >
      <Card tone="muted" style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}>
        <ShieldCheck size={22} color={colors.text} />
        <Text variant="caption" tone="secondary" style={{ flex: 1 }}>
          {t('documents.intro')}
        </Text>
      </Card>
      {documents.length === 0 ? <EmptyState icon={FileText} title={t('documents.empty')} /> : null}
      {documents.map((doc) => {
        const status = expiryStatus(doc, today);
        return (
          <PressableCard
            key={doc.id}
            testID={`document-${doc.id}`}
            onPress={() => router.push(`/documents/edit?id=${doc.id}`)}
            style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}
          >
            <AreaIcon
              area={status === 'expired' ? 'emergency' : status === 'expiring_soon' ? 'education' : 'housing'}
              icon={FileText}
              size={44}
            />
            <View style={{ flex: 1, gap: 4 }}>
              <Text variant="cardTitle">{doc.label || t(`documents.type_${doc.type}`)}</Text>
              {doc.label ? (
                <Text variant="caption" tone="secondary">
                  {t(`documents.type_${doc.type}`)}
                </Text>
              ) : null}
              <View style={{ flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap' }}>
                <Badge label={t(`documents.${STATUS_KEY[status]}`)} tone={STATUS_TONE[status]} />
                {doc.expiryDate ? <Badge label={t('documents.expiresOn', { date: date(doc.expiryDate) })} icon={CalendarClock} /> : null}
              </View>
            </View>
          </PressableCard>
        );
      })}
    </Screen>
  );
}
