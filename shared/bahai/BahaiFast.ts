import type { InferDocType } from 'ugly-app/shared';
import { BahaiFastAlarmSettingsSchema } from '../collections';

// --- Bahá'í Fast: March 2-20 each year (19 days) ---

export const BAHAI_FAST_START_MONTH = 3; // March
export const BAHAI_FAST_START_DAY = 2;
export const BAHAI_FAST_END_DAY = 20;
export const BAHAI_FAST_DAYS = 19;

/**
 * Check whether the given date falls within the Bahá'í Fast period (March 2-20).
 */
export function isBahaiFastDay(date: Date): boolean {
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  return (
    month === 3 && day >= BAHAI_FAST_START_DAY && day <= BAHAI_FAST_END_DAY
  );
}

/**
 * Get the Fast day number (1-19) for a given date, or null if not a Fast day.
 */
export function getBahaiFastDayNumber(date: Date): number | null {
  if (!isBahaiFastDay(date)) return null;
  return date.getUTCDate() - BAHAI_FAST_START_DAY + 1;
}

/**
 * Get the number of Fast days remaining (including today), or null if not a Fast day.
 */
export function getBahaiFastDaysRemaining(date: Date): number | null {
  if (!isBahaiFastDay(date)) return null;
  return BAHAI_FAST_END_DAY - date.getUTCDate() + 1;
}

/**
 * Get the number of days until the next Fast period starts.
 * Returns 0 if currently in the Fast period.
 */
export function getDaysUntilFast(date: Date): number {
  if (isBahaiFastDay(date)) return 0;

  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();

  // If we're past March 20, the next Fast is next year
  const fastStartYear =
    month > 3 || (month === 3 && day > BAHAI_FAST_END_DAY) ? year + 1 : year;
  const fastStart = new Date(
    Date.UTC(fastStartYear, BAHAI_FAST_START_MONTH - 1, BAHAI_FAST_START_DAY),
  );
  const now = new Date(Date.UTC(year, month - 1, day));
  const diffMs = fastStart.getTime() - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

// --- Alarm Settings ---

export type DailyPrayerType = 'none' | 'short' | 'medium' | 'long';

/** Preset sun-based time or a custom time in 'HH:MM' (24-hour) format. */
export type PrayerTimeSetting = string;

export function isPrayerTimePreset(
  value: string,
): value is 'sunrise' | 'noon' | 'sunset' {
  return value === 'sunrise' || value === 'noon' || value === 'sunset';
}

export type BahaiFastAlarmSettings = InferDocType<typeof BahaiFastAlarmSettingsSchema>;

export interface BahaiFastAlarmSettingsInput {
  enabled: boolean;
  sunriseEnabled: boolean;
  sunsetEnabled: boolean;
  minutesBeforeSunrise: number;
  minutesBeforeSunset: number;
  dailyPrayerType: DailyPrayerType;
  shortPrayerTime: PrayerTimeSetting;
  mediumPrayerTime1: PrayerTimeSetting;
  mediumPrayerTime2: PrayerTimeSetting;
  mediumPrayerTime3: PrayerTimeSetting;
  longPrayerTime: PrayerTimeSetting;
}

// --- Sun Times API ---

export interface BahaiFastSunTimesInput {
  latitude: number;
  longitude: number;
  date: string; // YYYY-MM-DD
}

export interface BahaiFastSunTimesOutput {
  sunrise: number; // Unix timestamp ms
  sunset: number; // Unix timestamp ms
  isFastDay: boolean;
  fastDayNumber: number | null; // 1-19
  fastDaysRemaining: number | null;
  daysUntilFast: number;
}
