import { SUPPORTED_LOCALES } from '@newhere/i18n';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { LanguageNotices } from '@/components/LanguageNotices';
import { OptionCard, Screen, Text } from '@/components/ui';
import { useAppStore } from '@/store/appStore';

export default function LanguagePicker() {
  const { t } = useTranslation();
  const locale = useAppStore((s) => s.locale);
  const setLocale = useAppStore((s) => s.setLocale);
  return (
    <Screen edges={[]}>
      <Text tone="secondary">{t('onboarding.language.hint')}</Text>
      {SUPPORTED_LOCALES.map((l) => (
        <OptionCard
          key={l}
          label={t(`languages.${l}`)}
          selected={locale === l}
          testID={`language-${l}`}
          onPress={() => {
            setLocale(l);
            if (router.canGoBack()) router.back();
          }}
        />
      ))}
      <LanguageNotices />
    </Screen>
  );
}
