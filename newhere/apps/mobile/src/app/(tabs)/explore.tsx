import { areaColors, palette } from '@newhere/config';
import { ARTICLE_CATEGORIES, localResourcesFor, searchArticles, type ArticleCategory } from '@newhere/domain';
import { router, useLocalSearchParams } from 'expo-router';
import { ExternalLink, MapPin, Search, X } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { AreaIcon, AreaSpot } from '@/components/illustrations';
import { ARTICLE_CATEGORY_VISUAL } from '@/components/illustrations/visuals';
import { openOfficialUrl } from '@/components/SourceList';
import { Banner, Button, Card, PressableCard, PressScale, Screen, Text } from '@/components/ui';
import { useArticles } from '@/hooks/useArticles';
import { useLocalized } from '@/hooks/useLocalized';
import { useAppStore } from '@/store/appStore';
import { useTheme } from '@/theme/ThemeProvider';

const PORTAL_URL = 'https://verwaltung.bund.de';

export default function Explore() {
  const { t } = useTranslation();
  const { colors, spacing, radius, typography } = useTheme();
  const { l, lg, locale } = useLocalized();
  const reduce = useReducedMotion();
  const params = useLocalSearchParams<{ section?: string; q?: string }>();
  const city = useAppStore((s) => s.profile?.location.city);
  const { articles } = useArticles();
  const [query, setQuery] = useState(params.q ?? '');
  const [category, setCategory] = useState<ArticleCategory | null>(params.section === 'authorities' ? 'authorities' : null);
  const [linkError, setLinkError] = useState(false);

  useEffect(() => {
    if (params.q !== undefined) setQuery(params.q);
    if (params.section === 'authorities') setCategory('authorities');
  }, [params.q, params.section]);

  const results = useMemo(() => {
    const filtered = category ? articles.filter((a) => a.category === category) : articles;
    return searchArticles(filtered, query, locale);
  }, [articles, category, query, locale]);
  const guides = results.filter((a) => a.kind === 'authority_guide');
  const library = results.filter((a) => a.kind === 'article');
  const usedCategories = ARTICLE_CATEGORIES.filter((c) => articles.some((a) => a.category === c));
  const browsing = !query.trim() && !category;

  return (
    <Screen testID="explore-screen">
      <View style={{ gap: spacing.xs }}>
        <Text variant="display" accessibilityRole="header">
          {t('explore.title')}
        </Text>
        <Text tone="secondary" style={{ fontSize: 17 }}>
          {t('explore.subtitle')}
        </Text>
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          borderRadius: radius.pill,
          paddingHorizontal: spacing.lg,
          backgroundColor: colors.surface,
          borderWidth: 2,
          borderColor: query ? colors.text : colors.border,
        }}
      >
        <Search size={22} color={colors.text} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('explore.searchPlaceholder')}
          placeholderTextColor={colors.textSecondary}
          accessibilityLabel={t('common.search')}
          testID="explore-search"
          returnKeyType="search"
          style={[typography.body, { flex: 1, minHeight: 58, color: colors.text }]}
        />
        {query ? (
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} hitSlop={12} onPress={() => setQuery('')}>
            <X size={20} color={colors.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.sm, paddingRight: spacing.lg }}
        style={{ marginHorizontal: -spacing.lg, paddingLeft: spacing.lg }}
      >
        {[null, ...usedCategories].map((c) => {
          const selected = category === c;
          const visual = c ? ARTICLE_CATEGORY_VISUAL[c] : null;
          const Icon = visual?.icon;
          return (
            <PressScale
              key={c ?? 'all'}
              testID={c ? `category-${c}` : 'category-all'}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setCategory(c)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                minHeight: 42,
                paddingHorizontal: spacing.md,
                borderRadius: radius.pill,
                backgroundColor: selected ? (visual ? areaColors[visual.area] : colors.primary) : colors.surface,
                borderWidth: 1.5,
                borderColor: selected ? palette.midnight : colors.border,
              }}
            >
              {Icon ? <Icon size={16} color={selected ? palette.midnight : colors.text} /> : null}
              <Text variant="label" style={{ color: selected ? (visual ? palette.midnight : colors.onPrimary) : colors.text }}>
                {c ? t(`categories.${c}`) : t('explore.all')}
              </Text>
            </PressScale>
          );
        })}
      </ScrollView>

      {browsing && localResourcesFor(city).length > 0 ? (
        <Card tone="journey" size="lg" style={{ gap: spacing.sm }} testID="explore-local">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <MapPin size={20} color={palette.midnight} />
            <Text variant="heading" tone="onArea">
              {t('local.title', { city: localResourcesFor(city)[0]!.city })}
            </Text>
          </View>
          {localResourcesFor(city).map((r) => (
            <PressScale
              key={r.id}
              accessibilityRole="link"
              accessibilityLabel={l(r.title)}
              onPress={async () => setLinkError(!(await openOfficialUrl(r.url)))}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
                minHeight: 48,
                borderTopWidth: 1,
                borderColor: 'rgba(25,24,45,0.12)',
                paddingTop: spacing.sm,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong" tone="onArea">
                  {l(r.title)}
                </Text>
                <Text variant="caption" tone="onAreaSecondary" numberOfLines={2}>
                  {l(r.description)}
                </Text>
              </View>
              <ExternalLink size={18} color={palette.midnight} />
            </PressScale>
          ))}
          <Text variant="caption" tone="onAreaSecondary">
            {t('local.pilot')}
          </Text>
        </Card>
      ) : null}

      {browsing ? (
        <>
          <Text variant="heading" accessibilityRole="header">
            {t('explore.browse')}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
            {usedCategories.map((c, i) => {
              const visual = ARTICLE_CATEGORY_VISUAL[c];
              const count = articles.filter((a) => a.category === c).length;
              const wide = i === 0;
              return (
                <Animated.View
                  key={c}
                  entering={reduce ? undefined : FadeInDown.delay(i * 50).duration(320)}
                  style={{ width: wide ? '100%' : '47%', flexGrow: 1 }}
                >
                  <PressableCard
                    tone={visual.area}
                    size="lg"
                    testID={`browse-${c}`}
                    onPress={() => setCategory(c)}
                    style={{
                      minHeight: wide ? 140 : 150,
                      gap: spacing.sm,
                      flexDirection: wide ? 'row' : 'column',
                      alignItems: wide ? 'center' : 'flex-start',
                    }}
                  >
                    <AreaSpot area={visual.area} icon={visual.icon} size={wide ? 84 : 56} variant={(i % 2) as 0 | 1} onColor />
                    <View style={{ gap: 2, flex: wide ? 1 : undefined }}>
                      <Text variant={wide ? 'heading' : 'cardTitle'} tone="onArea">
                        {t(`categories.${c}`)}
                      </Text>
                      <Text variant="caption" tone="onAreaSecondary">
                        {t('explore.guidesCount', { count })}
                      </Text>
                    </View>
                  </PressableCard>
                </Animated.View>
              );
            })}
          </View>
        </>
      ) : null}

      {!browsing && results.length === 0 ? <Text tone="secondary">{t('explore.noResults', { query })}</Text> : null}

      {!browsing && guides.length > 0 ? (
        <Text variant="heading" accessibilityRole="header">
          {t('explore.authorities')}
        </Text>
      ) : null}
      {!browsing &&
        guides.map((a) => (
          <PressableCard
            key={a.id}
            testID={`article-${a.id}`}
            onPress={() => router.push(`/article/${a.id}`)}
            style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}
          >
            <AreaIcon area="bureaucracy" icon={ARTICLE_CATEGORY_VISUAL.authorities.icon} size={44} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="cardTitle">{lg(a.title, a.germanTerm)}</Text>
              <Text variant="caption" tone="secondary" numberOfLines={2}>
                {l(a.summary)}
              </Text>
            </View>
          </PressableCard>
        ))}

      {!browsing && (guides.length > 0 || category === 'authorities') ? (
        <Card tone="muted" size="lg" style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}>
            <MapPin size={20} color={colors.text} />
            <Text variant="cardTitle" style={{ flex: 1 }}>
              {t('explore.localSearchTitle')}
              {city ? ` · ${city}` : ''}
            </Text>
          </View>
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

      {!browsing && library.length > 0 ? (
        <Text variant="heading" accessibilityRole="header">
          {t('explore.library')}
        </Text>
      ) : null}
      {(browsing ? articles.filter((a) => a.kind === 'article') : library).map((a, i) => {
        const visual = ARTICLE_CATEGORY_VISUAL[a.category];
        return (
          <PressableCard
            key={a.id}
            tone={i % 3 === 0 ? visual.area : 'surface'}
            size="lg"
            testID={`article-${a.id}`}
            onPress={() => router.push(`/article/${a.id}`)}
            style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}
          >
            <AreaIcon area={visual.area} icon={visual.icon} size={48} onColor={i % 3 === 0} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="cardTitle" tone={i % 3 === 0 ? 'onArea' : 'default'}>
                {lg(a.title, a.germanTerm)}
              </Text>
              <Text variant="caption" tone={i % 3 === 0 ? 'onAreaSecondary' : 'secondary'} numberOfLines={2}>
                {l(a.summary)}
              </Text>
            </View>
          </PressableCard>
        );
      })}
    </Screen>
  );
}
