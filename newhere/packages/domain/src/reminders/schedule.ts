import { addDays, compareIsoDates } from '../dates';
import type { IsoDate } from '../types';

export const REMINDER_PRESETS = [30, 14, 7, 3, 1] as const;

export interface ReminderOccurrence {
  /** Calendar date (device-local) on which the notification fires. */
  date: IsoDate;
  /** Local hour (0–23). Combined with `date` in the device time zone, so DST is handled by the OS. */
  hour: number;
  minute: number;
  daysBefore: number;
}

/**
 * Computes reminder occurrences for a due date.
 * Occurrences in the past (before `today`, or today after the reminder time) are dropped.
 */
export function computeReminderOccurrences(params: {
  dueDate: IsoDate;
  daysBefore: number[];
  today: IsoDate;
  hour?: number;
  minute?: number;
  /** Current local time in minutes since midnight, to drop reminders that already passed today. */
  nowMinutes?: number;
}): ReminderOccurrence[] {
  const hour = params.hour ?? 9;
  const minute = params.minute ?? 0;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) throw new RangeError('Invalid reminder time');
  const uniqueOffsets = [...new Set(params.daysBefore)].filter((d) => Number.isInteger(d) && d >= 0);
  return uniqueOffsets
    .map((daysBefore) => ({ date: addDays(params.dueDate, -daysBefore), hour, minute, daysBefore }))
    .filter((o) => {
      const cmp = compareIsoDates(o.date, params.today);
      if (cmp > 0) return true;
      if (cmp < 0) return false;
      return params.nowMinutes === undefined || hour * 60 + minute > params.nowMinutes;
    })
    .sort((a, b) => compareIsoDates(a.date, b.date));
}

/** Notification text must never reveal personal details on the lock screen. */
export const PRIVACY_SAFE_NOTIFICATION = {
  titleKey: 'notifications.genericTitle',
  bodyKey: 'notifications.genericBody',
} as const;
