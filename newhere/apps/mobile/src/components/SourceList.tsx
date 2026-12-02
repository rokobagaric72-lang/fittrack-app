import { getSource } from '@newhere/domain';
import * as WebBrowser from 'expo-web-browser';
import { ExternalLink } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useLocalized } from '@/hooks/useLocalized';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './ui';

export async function openOfficialUrl(url: string): Promise<boolean> {
  try {
    await WebBrowser.openBrowserAsync(url);
    return true;
  } catch {
    return false;
  }
}

/** Official sources with publisher and domain, so users can judge where information comes from. */
export function SourceList({ sourceIds, onError }: { sourceIds: string[]; onError?: () => void }) {
  const { t } = useTranslation();
  const { l } = useLocalized();
  const { colors, spacing } = useTheme();
  const sources = sourceIds.map(getSource).filter((s) => s !== undefined);
  if (sources.length === 0) return <Text tone="secondary">{t('task.noSources')}</Text>;
  return (
    <View style={{ gap: spacing.sm }}>
      {sources.map((source) => (
        <Pressable
          key={source.id}
          accessibilityRole="link"
          accessibilityLabel={t('article.openSource', { name: l(source.name) })}
          onPress={async () => {
            if (!(await openOfficialUrl(source.url))) onError?.();
          }}
          style={({ pressed }) => ({
            flexDirection: 'row',
            gap: spacing.sm,
            alignItems: 'flex-start',
            opacity: pressed ? 0.7 : 1,
            minHeight: 44,
          })}
        >
          <ExternalLink size={18} color={colors.primary} style={{ marginTop: 3 }} />
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong" tone="primary">
              {l(source.name)}
            </Text>
            <Text variant="caption" tone="secondary">
              {source.publisher} · {new URL(source.url).hostname.replace(/^www\./, '')}
            </Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}
