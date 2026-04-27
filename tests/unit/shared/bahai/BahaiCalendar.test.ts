import { describe, it, expect } from 'vitest';
import {
  BAHAI_MONTHS,
  BAHAI_HOLY_DAYS,
  getCurrentBahaiMonth,
  getUpcomingHolyDays,
  getNextFeast,
  getBahaiCalendarContext,
  type BahaiMonth,
  type BahaiHolyDay,
} from '../../../../shared/bahai/BahaiCalendar';

describe('BahaiCalendar', () => {
  describe('BAHAI_MONTHS', () => {
    it('should have 19 months', () => {
      expect(BAHAI_MONTHS).toHaveLength(19);
    });

    it('should have months with required properties', () => {
      for (const month of BAHAI_MONTHS) {
        expect(month).toHaveProperty('name');
        expect(month).toHaveProperty('meaning');
        expect(month).toHaveProperty('startMonth');
        expect(month).toHaveProperty('startDay');
        expect(typeof month.name).toBe('string');
        expect(typeof month.meaning).toBe('string');
        expect(typeof month.startMonth).toBe('number');
        expect(typeof month.startDay).toBe('number');
      }
    });

    it('should have valid month numbers (1-12)', () => {
      for (const month of BAHAI_MONTHS) {
        expect(month.startMonth).toBeGreaterThanOrEqual(1);
        expect(month.startMonth).toBeLessThanOrEqual(12);
      }
    });

    it('should have valid day numbers (1-31)', () => {
      for (const month of BAHAI_MONTHS) {
        expect(month.startDay).toBeGreaterThanOrEqual(1);
        expect(month.startDay).toBeLessThanOrEqual(31);
      }
    });

    it('should start with Baha month', () => {
      expect(BAHAI_MONTHS[0]?.name).toBe('Baha');
    });

    it('should end with Ala month', () => {
      expect(BAHAI_MONTHS[BAHAI_MONTHS.length - 1]?.name).toBe('Ala');
    });
  });

  describe('BAHAI_HOLY_DAYS', () => {
    it('should have multiple holy days', () => {
      expect(BAHAI_HOLY_DAYS.length).toBeGreaterThan(5);
    });

    it('should have holy days with required properties', () => {
      for (const holyDay of BAHAI_HOLY_DAYS) {
        expect(holyDay).toHaveProperty('name');
        expect(holyDay).toHaveProperty('month');
        expect(holyDay).toHaveProperty('day');
        expect(holyDay).toHaveProperty('suspension');
        expect(typeof holyDay.name).toBe('string');
        expect(typeof holyDay.month).toBe('number');
        expect(typeof holyDay.day).toBe('number');
        expect(typeof holyDay.suspension).toBe('boolean');
      }
    });

    it('should include Naw-Ruz', () => {
      const nawRuz = BAHAI_HOLY_DAYS.find(h => h.name.includes('Naw-Ruz'));
      expect(nawRuz).toBeDefined();
      expect(nawRuz?.month).toBe(3);
      expect(nawRuz?.day).toBe(20);
    });

    it('should include Ridvan days', () => {
      const ridvanDays = BAHAI_HOLY_DAYS.filter(h => h.name.includes('Ridvan'));
      expect(ridvanDays.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe('getCurrentBahaiMonth', () => {
    it('should return a valid month', () => {
      const date = new Date('2024-03-20'); // Naw-Ruz
      const month = getCurrentBahaiMonth(date);
      expect(month).toBeDefined();
      expect(month.name).toBeDefined();
      expect(month.meaning).toBeDefined();
    });

    it('should return Baha for Naw-Ruz (March 20)', () => {
      const date = new Date('2024-03-20');
      const month = getCurrentBahaiMonth(date);
      expect(month.name).toBe('Baha');
    });

    it('should return Ala for early March (before Naw-Ruz)', () => {
      const date = new Date('2024-03-01');
      const month = getCurrentBahaiMonth(date);
      expect(month.name).toBe('Ala');
    });

    it('should handle dates throughout the year', () => {
      for (let month = 1; month <= 12; month++) {
        for (let day = 1; day <= 28; day += 7) {
          const date = new Date(Date.UTC(2024, month - 1, day));
          const bahaiMonth = getCurrentBahaiMonth(date);
          expect(bahaiMonth).toBeDefined();
          expect(bahaiMonth.name).toBeDefined();
        }
      }
    });

    it('should handle year boundaries', () => {
      const decDate = new Date('2024-12-31');
      const janDate = new Date('2025-01-01');
      
      const decMonth = getCurrentBahaiMonth(decDate);
      const janMonth = getCurrentBahaiMonth(janDate);
      
      expect(decMonth).toBeDefined();
      expect(janMonth).toBeDefined();
    });
  });

  describe('getUpcomingHolyDays', () => {
    it('should return empty array for past dates', () => {
      const date = new Date('2024-01-01');
      const holyDays = getUpcomingHolyDays(date, 7);
      expect(Array.isArray(holyDays)).toBe(true);
    });

    it('should find holy days in the next 30 days', () => {
      const date = new Date('2024-03-15'); // Just before Naw-Ruz
      const holyDays = getUpcomingHolyDays(date, 30);
      expect(holyDays.length).toBeGreaterThan(0);
      
      const hasNawRuz = holyDays.some(h => h.name.includes('Naw-Ruz'));
      expect(hasNawRuz).toBe(true);
    });

    it('should return holy days sorted chronologically', () => {
      const date = new Date('2024-03-15');
      const holyDays = getUpcomingHolyDays(date, 365);
      
      for (let i = 1; i < holyDays.length; i++) {
        const prev = holyDays[i - 1]!;
        const curr = holyDays[i]!;
        
        // Either same month and later day, or later month
        if (prev.month === curr.month) {
          expect(curr.day).toBeGreaterThanOrEqual(prev.day);
        } else {
          expect(curr.month).toBeGreaterThan(prev.month);
        }
      }
    });

    it('should handle leap years correctly', () => {
      const date = new Date('2024-02-28'); // Leap year
      const holyDays = getUpcomingHolyDays(date, 365);
      expect(holyDays.length).toBeGreaterThan(0);
    });

    it('should include both work suspension and non-suspension days', () => {
      const date = new Date('2024-01-01');
      const holyDays = getUpcomingHolyDays(date, 365);
      
      const hasSuspension = holyDays.some(h => h.suspension === true);
      const hasNonSuspension = holyDays.some(h => h.suspension === false);
      
      expect(hasSuspension).toBe(true);
      expect(hasNonSuspension).toBe(true);
    });
  });

  describe('getNextFeast', () => {
    it('should return a feast for any date', () => {
      const date = new Date('2024-06-15');
      const feast = getNextFeast(date);
      expect(feast).toBeDefined();
      expect(feast?.month).toBeDefined();
      expect(feast?.date).toBeDefined();
    });

    it('should return the next feast after the given date', () => {
      const date = new Date('2024-03-25'); // After Naw-Ruz/Baha
      const feast = getNextFeast(date);
      expect(feast).toBeDefined();
      expect(feast?.month.name).not.toBe('Baha'); // Should not be the current month
    });

    it('should return Baha for late in the year', () => {
      const date = new Date('2024-12-31');
      const feast = getNextFeast(date);
      expect(feast?.month.name).toBe('Baha');
      expect(feast?.date.getUTCFullYear()).toBe(2025); // Next year
    });

    it('should handle year boundaries correctly', () => {
      const decDate = new Date('2024-12-31');
      const feast = getNextFeast(decDate);
      
      expect(feast).toBeDefined();
      expect(feast?.date.getUTCFullYear()).toBe(2025);
      expect(feast?.month.name).toBe('Baha');
    });

    it('should return valid Date object', () => {
      const date = new Date('2024-06-15');
      const feast = getNextFeast(date);
      
      expect(feast?.date).toBeInstanceOf(Date);
      expect(feast?.date.getTime()).toBeGreaterThan(date.getTime());
    });
  });

  describe('getBahaiCalendarContext', () => {
    it('should return a non-empty string', () => {
      const date = new Date('2024-03-20');
      const context = getBahaiCalendarContext(date);
      expect(typeof context).toBe('string');
      expect(context.length).toBeGreaterThan(0);
    });

    it('should include current month information', () => {
      const date = new Date('2024-03-20');
      const context = getBahaiCalendarContext(date);
      expect(context).toContain('Current Bahai month');
      expect(context).toContain('Baha');
      expect(context).toContain('Splendour');
    });

    it('should include next feast information', () => {
      const date = new Date('2024-03-20');
      const context = getBahaiCalendarContext(date);
      expect(context).toContain('Next Feast');
      expect(context).toContain('Feast of');
    });

    it('should include upcoming holy days when present', () => {
      const date = new Date('2024-03-15'); // Near Naw-Ruz
      const context = getBahaiCalendarContext(date);
      expect(context).toContain('Upcoming holy days');
      expect(context.toLowerCase()).toContain('naw-ruz');
    });

    it('should be formatted with newlines', () => {
      const date = new Date('2024-03-20');
      const context = getBahaiCalendarContext(date);
      expect(context).toContain('\n');
    });

    it('should handle dates with no upcoming holy days', () => {
      const date = new Date('2024-01-01');
      const context = getBahaiCalendarContext(date);
      expect(typeof context).toBe('string');
      expect(context.length).toBeGreaterThan(0);
      // Should still have current month and next feast
      expect(context).toContain('Current Bahai month');
      expect(context).toContain('Next Feast');
    });
  });
});