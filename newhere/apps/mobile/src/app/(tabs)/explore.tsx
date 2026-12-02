import { ARTICLE_CATEGORIES, searchArticles, type ArticleCategory } from '@newhere/domain';
import { router, useLocalSearchParams } from 'expo-router';
import { ExternalLink, Search } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { openOfficialUrl } from '@/components/SourceList';
import { Banner, Button, Card, Chip, PressableCard, Screen, SectionHeader, Text } from '@/components/ui';
import { useArticles } from '@/hooks/useArticles';
import { useLocalized } from '@/hooks/useLocalized';
import { useAppStore } from '@/store/appStore';
import { useTheme } from '@/theme/ThemeProvider';

const PORTAL_URL = 'https://verwaltung.bund.de';

export default function Explore() {
  const { t } = useTranslation();
  const { colors, spacing, radius, typography } = useTheme();
  const { l, lg, locale } = useLocalized();
  const params = useLocalSearchParams<{ section?: string }>();
  const city = useAppStore((s) => s.profile?.location.city);
  const { articles } = useArticles();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ArticleCategory | null>(params.section === 'authorities' ? 'authorities' : null);
  const [linkError, setLinkError] = useState(false);

  const results = useMemo(() => {
    const filtered = category ? articles.filter((a) => a.category === category) : articles;
    return searchArticles(filtered, query, locale);
  }, [articles, category, query, locale]);
  const guides = results.filter((a) => a.kind === 'authority_guide');
  const library = results.filter((a) => a.kind === 'article');
  const usedCategories = ARTICLE_CATEGORIES.filter((c) => articles.some((a) => a.category === c));

  return (
    <Screen testID="explore-screen">
      <Text variant="title" accessibilityRole="header">
        {t('explore.title')}
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: radius.md,
          paddingHorizontal: spacing.md,
          backgroundColor: colors.surface,
        }}
      >
        <Search size={20} color={colors.textSecondary} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('explore.searchPlaceholder')}
          placeholderTextColor={colors.textSecondary}
          accessibilityLabel={t('common.search')}
          testID="explore-search"
          returnKeyType="search"
          style={[typography.body, { flex: 1, minHeight: 52, color: colors.text }]}
        />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        <Chip label={t('explore.all')} selected={category === null} onPress={() => setCategory(null)} />
        {usedCategories.map((c) => (
          <Chip key={c} label={t(`categories.${c}`)} selected={category === c} onPress={() => setCategory(c)} testID={`category-${c}`} />
        ))}
      </ScrollView>

      {results.length === 0 ? <Text tone="secondary">{t('explore.noResults', { query })}</Text> : null}

      {guides.length > 0 ? <SectionHeader title={t('explore.authorities')} /> : null}
      {guides.map((a) => (
        <PressableCard key={a.id} testID={`article-${a.id}`} onPress={() => router.push(`/article/${a.id}`)} style={{ gap: spacing.xs }}>
          <Text variant="bodyStrong">{lg(a.title, a.germanTerm)}</Text>
          <Text variant="caption" tone="secondary">
            {l(a.summary)}
          </Text>
        </PressableCard>
      ))}

      {guides.length > 0 || category === 'authorities' ? (
        <Card tone="muted" style={{ gap: spacing.sm }}>
          <Text variant="bodyStrong">
            {t('explore.localSearchTitle')}
            {city ? ` · ${city}` : ''}
          </Text>
          <Text variant="caption" tone="secondary">
            {t('explore.localSearchBody')}
          </Text>
          <Button
            label={t('explore.openOfficialPortal')}
            icon={ExternalLink}
            variant="secondary"
            compact
            fullWidth={false}
            onPress={async () => setLinkError(!(await openOfficialUrl(PORTAL_URL)))}
          />
          {linkError ? <Banner tone="error" text={t('errors.sourceUnavailable')} /> : null}
        </Card>
      ) : null}

      {library.length > 0 ? <SectionHeader title={t('explore.library')} /> : null}
      {library.map((a) => (
        <PressableCard key={a.id} testID={`article-${a.id}`} onPress={() => router.push(`/article/${a.id}`)} style={{ gap: spacing.xs }}>
          <Text variant="bodyStrong">{lg(a.title, a.germanTerm)}</Text>
          <Text variant="caption" tone="secondary">
            {l(a.summary)}
          </Text>
        </PressableCard>
      ))}
    </Screen>
  );
}
