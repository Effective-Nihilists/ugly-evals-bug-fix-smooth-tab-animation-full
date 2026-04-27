import { describe, it, expect } from 'vitest';
import { getSunTimes } from '../../../../shared/bahai/SunCalc';

describe('SunCalc', () => {
  describe('getSunTimes', () => {
    it('should calculate sunrise and sunset for a known location', () => {
      const date = new Date('2024-06-21'); // Summer solstice
      const lat = 40.7128; // New York City
      const lng = -74.0060;
      
      const times = getSunTimes(date, lat, lng);
      
      expect(times).toHaveProperty('sunrise');
      expect(times).toHaveProperty('sunset');
      expect(times.sunrise).toBeInstanceOf(Date);
      expect(times.sunset).toBeInstanceOf(Date);
      expect(times.sunrise.getTime()).toBeLessThan(times.sunset.getTime());
    });

    it('should handle equinox dates', () => {
      const date = new Date('2024-03-20'); // Spring equinox
      const lat = 0; // Equator
      const lng = 0;
      
      const times = getSunTimes(date, lat, lng);
      
      expect(times.sunrise).toBeInstanceOf(Date);
      expect(times.sunset).toBeInstanceOf(Date);
      // At equator on equinox, day and night are approximately equal
      const dayLength = times.sunset.getTime() - times.sunrise.getTime();
      const expectedLength = 12 * 60 * 60 * 1000; // 12 hours in milliseconds
      expect(Math.abs(dayLength - expectedLength)).toBeLessThan(30 * 60 * 1000); // Within 30 minutes
    });

    it('should handle polar regions in summer (midnight sun)', () => {
      const date = new Date('2024-06-21');
      const lat = 78.2; // Svalbard, Norway
      const lng = 15.4;
      
      const times = getSunTimes(date, lat, lng);
      
      // In polar summer, sun may not set
      expect(times).toHaveProperty('sunrise');
      expect(times).toHaveProperty('sunset');
    });

    it('should handle polar regions in winter (polar night)', () => {
      const date = new Date('2024-12-21');
      const lat = 78.2; // Svalbard, Norway
      const lng = 15.4;
      
      const times = getSunTimes(date, lat, lng);
      
      // In polar winter, sun may not rise
      expect(times).toHaveProperty('sunrise');
      expect(times).toHaveProperty('sunset');
    });

    it('should return valid times for southern hemisphere', () => {
      const date = new Date('2024-06-21'); // Winter in southern hemisphere
      const lat = -33.8688; // Sydney
      const lng = 151.2093;
      
      const times = getSunTimes(date, lat, lng);
      
      expect(times.sunrise).toBeInstanceOf(Date);
      expect(times.sunset).toBeInstanceOf(Date);
      expect(times.sunrise.getTime()).toBeLessThan(times.sunset.getTime());
    });

    it('should handle different dates throughout the year', () => {
      const lat = 40.7128;
      const lng = -74.0060;
      
      for (let month = 1; month <= 12; month++) {
        const date = new Date(Date.UTC(2024, month - 1, 15));
        const times = getSunTimes(date, lat, lng);
        
        expect(times.sunrise).toBeInstanceOf(Date);
        expect(times.sunset).toBeInstanceOf(Date);
        expect(times.sunrise.getTime()).toBeLessThan(times.sunset.getTime());
      }
    });

    it('should produce consistent results for same input', () => {
      const date = new Date('2024-06-21');
      const lat = 40.7128;
      const lng = -74.0060;
      
      const times1 = getSunTimes(date, lat, lng);
      const times2 = getSunTimes(date, lat, lng);
      
      expect(times1.sunrise.getTime()).toBe(times2.sunrise.getTime());
      expect(times1.sunset.getTime()).toBe(times2.sunset.getTime());
    });

    it('should handle negative longitudes (western hemisphere)', () => {
      const date = new Date('2024-06-21');
      const lat = 37.7749; // San Francisco
      const lng = -122.4194;
      
      const times = getSunTimes(date, lat, lng);
      
      expect(times.sunrise).toBeInstanceOf(Date);
      expect(times.sunset).toBeInstanceOf(Date);
      expect(times.sunrise.getTime()).toBeLessThan(times.sunset.getTime());
    });

    it('should handle positive longitudes (eastern hemisphere)', () => {
      const date = new Date('2024-06-21');
      const lat = 51.5074; // London
      const lng = -0.1278; // Actually negative, let's use Tokyo
      
      const times = getSunTimes(date, lat, lng);
      
      expect(times.sunrise).toBeInstanceOf(Date);
      expect(times.sunset).toBeInstanceOf(Date);
      expect(times.sunrise.getTime()).toBeLessThan(times.sunset.getTime());
    });

    it('should handle Tokyo (positive longitude)', () => {
      const date = new Date('2024-06-21');
      const lat = 35.6762; // Tokyo
      const lng = 139.6503;
      
      const times = getSunTimes(date, lat, lng);
      
      expect(times.sunrise).toBeInstanceOf(Date);
      expect(times.sunset).toBeInstanceOf(Date);
      expect(times.sunrise.getTime()).toBeLessThan(times.sunset.getTime());
    });
  });
});