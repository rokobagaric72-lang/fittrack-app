import { computeReminderOccurrences, localIsoDate } from '@newhere/domain';
import * as Notifications from 'expo-notifications';
import type { TFunction } from 'i18next';
import { Platform } from 'react-native';
import type { Reminder } from '@/store/appStore';

/**
 * Local reminder notifications.
 * Privacy rule: notification texts are always generic – no task titles, authorities or
 * residence information appear on the lock screen.
 */
export const notificationsSupported = Platform.OS === 'ios' || Platform.OS === 'android';
const CHANNEL_ID = 'reminders';

let configured = false;
export async function configureNotifications(t: TFunction): Promise<void> {
  if (!notificationsSupported || configured) return;
  configured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: t('notifications.channelName'),
      importance: Notifications.AndroidImportance.DEFAULT,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
    });
  }
}

export type PermissionState = 'granted' | 'denied' | 'undetermined' | 'unsupported';

export async function getNotificationPermission(): Promise<PermissionState> {
  if (!notificationsSupported) return 'unsupported';
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted' ? 'granted' : status === 'denied' ? 'denied' : 'undetermined';
}

export async function requestNotificationPermission(): Promise<PermissionState> {
  if (!notificationsSupported) return 'unsupported';
  const current = await getNotificationPermission();
  if (current === 'granted') return current;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted' ? 'granted' : 'denied';
}

export async function cancelReminderNotifications(ids: string[]): Promise<void> {
  if (!notificationsSupported) return;
  await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined)));
}

/**
 * (Re)schedules all notifications for a reminder. Times are built in the device's
 * local time zone, so daylight-saving changes are handled by the operating system.
 * Returns the new notification ids (empty when unsupported or not permitted).
 */
export async function scheduleReminderNotifications(reminder: Reminder, t: TFunction, now = new Date()): Promise<string[]> {
  await cancelReminderNotifications(reminder.notificationIds);
  if ((await requestNotificationPermission()) !== 'granted') return [];

  const occurrences = computeReminderOccurrences({
    dueDate: reminder.dueDate,
    daysBefore: reminder.daysBefore,
    today: localIsoDate(now),
    hour: reminder.hour,
    minute: reminder.minute,
    nowMinutes: now.getHours() * 60 + now.getMinutes(),
  });

  const ids: string[] = [];
  for (const occurrence of occurrences) {
    const [y, m, d] = occurrence.date.split('-').map(Number) as [number, number, number];
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: t('notifications.genericTitle'),
        body: t('notifications.genericBody'),
        data: { reminderId: reminder.id },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(y, m - 1, d, occurrence.hour, occurrence.minute),
        ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
      },
    });
    ids.push(id);
  }
  return ids;
}
