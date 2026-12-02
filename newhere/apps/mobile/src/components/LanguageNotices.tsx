import { isRtl, MACHINE_TRANSLATED_LOCALES } from '@newhere/i18n';
import { I18nManager, Platform } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '@/store/appStore';
import { Banner } from './ui';

/** Honest notices for machine-assisted translations and the RTL layout switch (native needs a restart). */
export function LanguageNotices() {
  const { t } = useTranslation();
  const locale = useAppStore((s) => s.locale);
  const needsRestart = Platform.OS !== 'web' && I18nManager.isRTL !== isRtl(locale);
  return (
    <>
      {MACHINE_TRANSLATED_LOCALES.includes(locale) ? <Banner tone="warning" text={t('settings.machineTranslation')} /> : null}
      {needsRestart ? <Banner text={t('settings.rtlRestart')} /> : null}
    </>
  );
}

/** Shown on content screens when the UI language has no content translation yet. */
export function ContentLanguageNotice() {
  const { t } = useTranslation();
  const locale = useAppStore((s) => s.locale);
  return MACHINE_TRANSLATED_LOCALES.includes(locale) ? <Banner text={t('common.contentInEnglish')} /> : null;
}
