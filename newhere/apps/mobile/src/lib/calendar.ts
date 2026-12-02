import { buildIcs, type CalendarEvent } from '@newhere/domain';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

/**
 * Exports deadlines as an .ics file and hands it to the OS share sheet
 * ("Add to Calendar" on iOS / calendar apps on Android). Web: file download.
 * Returns false if sharing is not available.
 */
export async function exportToCalendar(events: CalendarEvent[], filename = 'newhere-deadlines.ics'): Promise<boolean> {
  const ics = buildIcs(events, new Date());
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    return true;
  }
  if (!(await Sharing.isAvailableAsync())) return false;
  const file = new File(Paths.cache, filename);
  if (file.exists) file.delete();
  file.create();
  file.write(ics);
  await Sharing.shareAsync(file.uri, { mimeType: 'text/calendar', UTI: 'public.calendar-event', dialogTitle: filename });
  return true;
}
