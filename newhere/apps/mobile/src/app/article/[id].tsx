import { trustLevel, type LocalizedText } from '@newhere/domain';
import { Stack, useLocalSearchParams } from 'expo-router';
import { BadgeCheck, ExternalLink, FileWarning, HelpCircle, PenLine } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ContentLanguageNotice } from '@/components/LanguageNotices';
import { openOfficialUrl, SourceList } from '@/components/SourceList';
import { Badge, Banner, Button, Card, EmptyState, Screen, Text } from '@/components/ui';
import { useArticles } from '@/hooks/useArticles';
import { useLocalized } from '@/hooks/useLocalized';
import { useToday } from '@/hooks/useToday';
import { useTheme } from '@/theme/ThemeProvider';

export default function ArticleDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const { l, lg, date } = useLocalized();
  const today = useToday();
  const { articles } = useArticles();
  const [linkError, setLinkError] = useState(false);
  const article = articles.find((a) => a.id === id);

  if (!article) {
    return (
      <Screen edges={[]}>
        <EmptyState icon={HelpCircle} title={t('article.notFound')} />
      </Screen>
    );
  }

  const trust = trustLevel(article, today);
  const trustBadge = {
    verified: {
      icon: BadgeCheck,
      tone: 'success' as const,
      label: t('article.trust.verified', { date: article.lastReviewedAt ? date(article.lastReviewedAt) : '' }),
    },
    unreviewed: { icon: PenLine, tone: 'warning' as const, label: t('article.trust.unreviewed') },
    outdated: { icon: FileWarning, tone: 'error' as const, label: t('article.trust.outdated') },
  }[trust];

  const list = (items: LocalizedText[]) =>
    items.map((item, i) => (
      <View key={i} style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Text tone="primary">•</Text>
        <Text style={{ flex: 1 }}>{l(item)}</Text>
      </View>
    ));

  const g = article.guide;
  const guideSections: [string, LocalizedText | LocalizedText[]][] = g
    ? [
        ['whatItDoes', g.whatItDoes],
        ['whenNeeded', g.whenNeeded],
        ['documents', g.documents],
        ['howToPrepare', g.howToPrepare],
        ['findOffice', g.findOffice],
        ['appointment', g.appointment],
        ['questionsToAsk', g.questionsToAsk],
        ['mistakesToAvoid', g.mistakesToAvoid],
      ]
    : [];

  return (
    <Screen edges={[]} testID="article-detail">
      <Stack.Screen options={{ title: t(`categories.${article.category}`) }} />
      <ContentLanguageNotice />
      <Text variant="title" accessibilityRole="header">
        {lg(article.title, article.germanTerm)}
      </Text>
      {article.germanTerm ? (
        <Text variant="caption" tone="secondary">
          {t('article.germanTerm')}: {article.germanTerm}
        </Text>
      ) : null}
      <Badge label={trustBadge.label} tone={trustBadge.tone} icon={trustBadge.icon} />
      <Text tone="secondary">{l(article.summary)}</Text>

      {article.sections.map((section, i) => (
        <Card key={i} style={{ gap: spacing.sm }}>
          <Text variant="heading">{l(section.heading)}</Text>
          {section.body ? <Text>{l(section.body)}</Text> : null}
          {section.bullets ? list(section.bullets) : null}
        </Card>
      ))}

      {guideSections.map(([key, value]) => (
        <Card key={key} style={{ gap: spacing.sm }}>
          <Text variant="heading">{t(`article.guide.${key}`)}</Text>
          {Array.isArray(value) ? list(value) : <Text>{l(value)}</Text>}
          {key === 'findOffice' ? (
            <Button
              label={t('explore.openOfficialPortal')}
              icon={ExternalLink}
              variant="secondary"
              compact
              fullWidth={false}
              onPress={async () => setLinkError(!(await openOfficialUrl('https://verwaltung.bund.de')))}
            />
          ) : null}
        </Card>
      ))}
      {linkError ? <Banner tone="error" text={t('errors.sourceUnavailable')} /> : null}

      <Card style={{ gap: spacing.sm }}>
        <Text variant="heading">{t('article.sources')}</Text>
        <SourceList sourceIds={article.sourceIds} onError={() => setLinkError(true)} />
      </Card>
      <Banner text={t('article.disclaimer')} />
      <Text variant="caption" tone="secondary" style={{ color: colors.textSecondary }}>
        {t('common.independence')}
      </Text>
    </Screen>
  );
}
