import { describe, it, expect } from 'vitest';
import {
  isBahaiFastDay,
  getBahaiFastDayNumber,
  getBahaiFastDaysRemaining,
  getDaysUntilFast,
  isPrayerTimePreset,
  BAHAI_FAST_DAYS,
  BAHAI_FAST_START_DAY,
  BAHAI_FAST_END_DAY,
  type PrayerTimeSetting,
} from '../../../../shared/bahai/BahaiFast';

describe('BahaiFast', () => {
  describe('isBahaiFastDay', () => {
    it('should return true for dates during the fast (March 2-20)', () => {
      expect(isBahaiFastDay(new Date('2024-03-02'))).toBe(true);
      expect(isBahaiFastDay(new Date('2024-03-10'))).toBe(true);
      expect(isBahaiFastDay(new Date('2024-03-20'))).toBe(true);
    });

    it('should return false for dates outside the fast', () => {
      expect(isBahaiFastDay(new Date('2024-03-01'))).toBe(false);
      expect(isBahaiFastDay(new Date('2024-03-21'))).toBe(false);
      expect(isBahaiFastDay(new Date('2024-06-15'))).toBe(false);
      expect(isBahaiFastDay(new Date('2024-12-31'))).toBe(false);
    });

    it('should return false for non-March months', () => {
      expect(isBahaiFastDay(new Date('2024-01-01'))).toBe(false);
      expect(isBahaiFastDay(new Date('2024-02-28'))).toBe(false);
      expect(isBahaiFastDay(new Date('2024-04-01'))).toBe(false);
      expect(isBahaiFastDay(new Date('2024-11-15'))).toBe(false);
    });

    it('should work for different years', () => {
      expect(isBahaiFastDay(new Date('2025-03-10'))).toBe(true);
      expect(isBahaiFastDay(new Date('2023-03-15'))).toBe(true);
      expect(isBahaiFastDay(new Date('2026-03-01'))).toBe(false);
    });
  });

  describe('getBahaiFastDayNumber', () => {
    it('should return day number 1-19 for fast days', () => {
      expect(getBahaiFastDayNumber(new Date('2024-03-02'))).toBe(1);
      expect(getBahaiFastDayNumber(new Date('2024-03-10'))).toBe(9);
      expect(getBahaiFastDayNumber(new Date('2024-03-20'))).toBe(19);
    });

    it('should return null for non-fast days', () => {
      expect(getBahaiFastDayNumber(new Date('2024-03-01'))).toBeNull();
      expect(getBahaiFastDayNumber(new Date('2024-03-21'))).toBeNull();
      expect(getBahaiFastDayNumber(new Date('2024-06-15'))).toBeNull();
    });

    it('should return null for non-March months', () => {
      expect(getBahaiFastDayNumber(new Date('2024-01-15'))).toBeNull();
      expect(getBahaiFastDayNumber(new Date('2024-12-25'))).toBeNull();
    });
  });

  describe('getBahaiFastDaysRemaining', () => {
    it('should return correct days remaining during fast', () => {
      expect(getBahaiFastDaysRemaining(new Date('2024-03-02'))).toBe(19);
      expect(getBahaiFastDaysRemaining(new Date('2024-03-10'))).toBe(11);
      expect(getBahaiFastDaysRemaining(new Date('2024-03-20'))).toBe(1);
    });

    it('should return null for non-fast days', () => {
      expect(getBahaiFastDaysRemaining(new Date('2024-03-01'))).toBeNull();
      expect(getBahaiFastDaysRemaining(new Date('2024-03-21'))).toBeNull();
      expect(getBahaiFastDaysRemaining(new Date('2024-06-15'))).toBeNull();
    });

    it('should add up to 19 days from any fast day', () => {
      for (let day = 2; day <= 20; day++) {
        const date = new Date(Date.UTC(2024, 2, day)); // March is month 2 (0-indexed)
        const dayNumber = getBahaiFastDayNumber(date);
        const remaining = getBahaiFastDaysRemaining(date);
        expect(remaining).toBe(BAHAI_FAST_END_DAY - day + 1);
      }
    });
  });

  describe('getDaysUntilFast', () => {
    it('should return 0 during the fast', () => {
      expect(getDaysUntilFast(new Date('2024-03-05'))).toBe(0);
      expect(getDaysUntilFast(new Date('2024-03-15'))).toBe(0);
      expect(getDaysUntilFast(new Date('2024-03-20'))).toBe(0);
    });

    it('should return positive days before the fast', () => {
      expect(getDaysUntilFast(new Date('2024-01-01'))).toBe(61); // ~61 days to March 2
      expect(getDaysUntilFast(new Date('2024-03-01'))).toBe(1);
    });

    it('should return positive days after the fast', () => {
      const days = getDaysUntilFast(new Date('2024-03-21'));
      expect(days).toBeGreaterThan(0);
      expect(days).toBeLessThan(365);
    });

    it('should handle year boundary correctly', () => {
      // After fast ends in 2024, next fast is in 2025
      const days = getDaysUntilFast(new Date('2024-12-31'));
      expect(days).toBeGreaterThan(60); // Should be around 61-62 days
    });

    it('should handle January correctly', () => {
      const daysInJanuary = getDaysUntilFast(new Date('2025-01-01'));
      expect(daysInJanuary).toBe(60); // Jan 1 to March 2 is ~60 days
    });
  });

  describe('isPrayerTimePreset', () => {
    it('should return true for preset values', () => {
      expect(isPrayerTimePreset('sunrise')).toBe(true);
      expect(isPrayerTimePreset('noon')).toBe(true);
      expect(isPrayerTimePreset('sunset')).toBe(true);
    });

    it('should return false for custom time strings', () => {
      expect(isPrayerTimePreset('06:30')).toBe(false);
      expect(isPrayerTimePreset('18:45')).toBe(false);
      expect(isPrayerTimePreset('12:00')).toBe(false);
    });

    it('should return false for invalid strings', () => {
      expect(isPrayerTimePreset('morning')).toBe(false);
      expect(isPrayerTimePreset('sunrisee')).toBe(false);
      expect(isPrayerTimePreset('')).toBe(false);
    });

    it('should handle mixed case', () => {
      expect(isPrayerTimePreset('Sunrise')).toBe(false);
      expect(isPrayerTimePreset('NOON')).toBe(false);
    });
  });

  describe('constants', () => {
    it('should have correct fast duration', () => {
      expect(BAHAI_FAST_DAYS).toBe(19);
    });

    it('should have correct start day', () => {
      expect(BAHAI_FAST_START_DAY).toBe(2);
    });

    it('should have correct end day', () => {
      expect(BAHAI_FAST_END_DAY).toBe(20);
    });
  });
});
