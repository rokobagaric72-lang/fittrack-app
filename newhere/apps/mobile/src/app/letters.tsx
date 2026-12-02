import { LETTER_CHECKLIST, LETTER_SCAM_SIGNS, LETTER_TERMS, normalize } from '@newhere/domain';
import { router } from 'expo-router';
import { AlertTriangle, BellPlus, CheckCircle2, Circle, Clock, ScanLine, Search, UsersRound } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AreaIcon } from '@/components/illustrations';
import { Badge, Banner, Button, Card, Screen, Text } from '@/components/ui';
import { useLocalized } from '@/hooks/useLocalized';
import { haptics } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';

/** Letter helper – guided reading of official letters without AI or uploads. */
export default function Letters() {
  const { t } = useTranslation();
  const { l } = useLocalized();
  const { colors, spacing, radius, typography } = useTheme();
  const [checked, setChecked] = useState<number[]>([]);
  const [query, setQuery] = useState('');

  const terms = useMemo(() => {
    const q = normalize(query);
    if (!q) return LETTER_TERMS;
    return LETTER_TERMS.filter((term) => normalize(`${term.term} ${l(term.meaning)} ${l(term.hint)}`).includes(q));
  }, [query, l]);

  return (
    <Screen edges={[]} testID="letters-screen">
      <Card tone="bureaucracy" size="lg" style={{ gap: spacing.sm }}>
        <Text variant="title" tone="onArea" accessibilityRole="header">
          {t('letters.title')}
        </Text>
        <Text tone="onAreaSecondary">{t('letters.intro')}</Text>
      </Card>

      <Text variant="heading" accessibilityRole="header">
        {t('letters.checklistTitle')}
      </Text>
      <Card style={{ gap: spacing.xs, paddingVertical: spacing.sm }}>
        {LETTER_CHECKLIST.map((item, i) => {
          const done = checked.includes(i);
          const Icon = done ? CheckCircle2 : Circle;
          return (
            <Pressable
              key={i}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: done }}
              onPress={() => {
                haptics.tap();
                setChecked((c) => (done ? c.filter((x) => x !== i) : [...c, i]));
              }}
              style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center', minHeight: 48 }}
            >
              <Icon size={24} color={done ? colors.successText : colors.textSecondary} />
              <Text style={{ flex: 1, textDecorationLine: done ? 'line-through' : 'none' }} tone={done ? 'secondary' : 'default'}>
                {l(item)}
              </Text>
            </Pressable>
          );
        })}
      </Card>
      <Button
        label={t('letters.addDeadline')}
        icon={BellPlus}
        variant="secondary"
        onPress={() => router.push('/reminders/new?kind=authority_notified')}
        testID="letters-add-deadline"
      />

      <Text variant="heading" accessibilityRole="header">
        {t('letters.glossaryTitle')}
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          borderRadius: radius.pill,
          paddingHorizontal: spacing.lg,
          borderWidth: 1.5,
          borderColor: colors.border,
          backgroundColor: colors.surface,
        }}
      >
        <Search size={20} color={colors.textSecondary} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('letters.searchPlaceholder')}
          placeholderTextColor={colors.textSecondary}
          accessibilityLabel={t('letters.searchPlaceholder')}
          style={[typography.body, { flex: 1, minHeight: 52, color: colors.text }]}
          testID="letters-search"
        />
      </View>
      {terms.map((term) => (
        <Card key={term.term} style={{ gap: spacing.xs }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' }}>
            <Text variant="cardTitle">{term.term}</Text>
            {term.urgent ? <Badge label={t('letters.urgent')} tone="warning" icon={Clock} /> : null}
          </View>
          <Text variant="bodyStrong" tone="secondary">
            {l(term.meaning)}
          </Text>
          <Text>{l(term.hint)}</Text>
        </Card>
      ))}

      <Card tone="warning" style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}>
          <AlertTriangle size={20} color={colors.warningText} />
          <Text variant="cardTitle" tone="warning">
            {t('letters.scamTitle')}
          </Text>
        </View>
        {LETTER_SCAM_SIGNS.map((sign, i) => (
          <Text key={i} tone="warning">
            • {l(sign)}
          </Text>
        ))}
      </Card>

      <Button label={t('letters.getHelp')} icon={UsersRound} onPress={() => router.push('/find-help')} />
      <Card tone="muted" style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}>
        <AreaIcon area="ai" icon={ScanLine} size={40} />
        <Text variant="caption" tone="secondary" style={{ flex: 1 }}>
          {t('letters.scannerPlanned')}
        </Text>
        <Badge label={t('common.planned')} />
      </Card>
      <Banner text={t('letters.disclaimer')} />
    </Screen>
  );
}
