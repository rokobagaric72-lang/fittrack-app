import { Platform, Share } from 'react-native';
import { useAppStore } from '@/store/appStore';

/** Local (device) data export for guests – same content categories as the server export. */
export function localExport() {
  const s = useAppStore.getState();
  return {
    exported_at: new Date().toISOString(),
    source: 'device',
    locale: s.locale,
    theme: s.theme,
    onboarding_answers: s.profile,
    consent_personalization: s.consentPersonalization,
    tasks: Object.values(s.taskStates),
    reminders: s.reminders.map(({ notificationIds: _n, ...r }) => r),
    documents: s.documents,
    document_checks: s.documentChecks,
  };
}

/** Hands the export to the OS share sheet (native) or downloads a JSON file (web). */
export async function shareJson(data: unknown, filename = 'newhere-export.json'): Promise<void> {
  const json = JSON.stringify(data, null, 2);
  if (Platform.OS === 'web') {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  await Share.share({ message: json, title: filename });
}
