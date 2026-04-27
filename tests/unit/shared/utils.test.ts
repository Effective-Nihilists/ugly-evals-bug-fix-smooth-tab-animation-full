import { describe, it, expect } from 'vitest';
import { getSunTimes } from '../../../shared/bahai/SunCalc';
import { 
  bahaiAuthorLabels, 
  bahaiTextCategoryLabels, 
  bahaiTextIdToFileId,
  fileIdToBahaiBookId 
} from '../../../shared/bahai/BahaiText';
import {
  prayerCategorySlug,
  BAHAI_PRAYER_TAG,
  bahaiPrayerCategories,
  bahaiPrayerCategoryMap
} from '../../../shared/bahai/BahaiPrayer';

describe('Utils', () => {
  describe('getSunTimes', () => {
    it('should calculate sunrise and sunset for New York City', () => {
      const date = new Date('2024-06-21');
      const lat = 40.7128;
      const lng = -74.0060;
      
      const times = getSunTimes(date, lat, lng);
      
      expect(times.sunrise).toBeInstanceOf(Date);
      expect(times.sunset).toBeInstanceOf(Date);
      expect(times.sunrise.getTime()).toBeLessThan(times.sunset.getTime());
    });

    it('should handle polar regions in summer (midnight sun)', () => {
      const date = new Date('2024-06-21');
      const lat = 78.2;
      const lng = 15.4;
      
      const times = getSunTimes(date, lat, lng);
      
      expect(times).toHaveProperty('sunrise');
      expect(times).toHaveProperty('sunset');
    });

    it('should handle southern hemisphere locations', () => {
      const date = new Date('2024-06-21');
      const lat = -33.8688;
      const lng = 151.2093;
      
      const times = getSunTimes(date, lat, lng);
      
      expect(times.sunrise).toBeInstanceOf(Date);
      expect(times.sunset).toBeInstanceOf(Date);
      expect(times.sunrise.getTime()).toBeLessThan(times.sunset.getTime());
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
  });

  describe('bahaiAuthorLabels', () => {
    it('should have all expected authors', () => {
      expect(bahaiAuthorLabels).toHaveProperty('bahaullah');
      expect(bahaiAuthorLabels).toHaveProperty('bab');
      expect(bahaiAuthorLabels).toHaveProperty('abdulbaha');
      expect(bahaiAuthorLabels).toHaveProperty('shoghieffendi');
      expect(bahaiAuthorLabels).toHaveProperty('uhj');
      expect(bahaiAuthorLabels).toHaveProperty('other');
    });

    it('should have properly formatted author names', () => {
      expect(bahaiAuthorLabels.bahaullah).toContain("Bahá'u'lláh");
      expect(bahaiAuthorLabels.bab).toContain('Báb');
      expect(bahaiAuthorLabels.abdulbaha).toContain("'Abdu'l-Bahá");
      expect(bahaiAuthorLabels.shoghieffendi).toBe('Shoghi Effendi');
      expect(bahaiAuthorLabels.uhj).toBe('Universal House of Justice');
    });

    it('should not be empty', () => {
      Object.values(bahaiAuthorLabels).forEach(name => {
        expect(name.length).toBeGreaterThan(0);
      });
    });
  });

  describe('bahaiTextCategoryLabels', () => {
    it('should have all expected categories', () => {
      expect(bahaiTextCategoryLabels).toHaveProperty('scripture');
      expect(bahaiTextCategoryLabels).toHaveProperty('interpretation');
      expect(bahaiTextCategoryLabels).toHaveProperty('prayer');
      expect(bahaiTextCategoryLabels).toHaveProperty('guidance');
      expect(bahaiTextCategoryLabels).toHaveProperty('history');
      expect(bahaiTextCategoryLabels).toHaveProperty('compilation');
      expect(bahaiTextCategoryLabels).toHaveProperty('ruhi');
    });

    it('should have properly formatted category labels', () => {
      expect(bahaiTextCategoryLabels.scripture).toBe('Scripture');
      expect(bahaiTextCategoryLabels.interpretation).toBe('Interpretation');
      expect(bahaiTextCategoryLabels.prayer).toBe('Prayers');
      expect(bahaiTextCategoryLabels.guidance).toBe('Guidance');
      expect(bahaiTextCategoryLabels.history).toBe('History');
      expect(bahaiTextCategoryLabels.compilation).toBe('Compilations');
      expect(bahaiTextCategoryLabels.ruhi).toBe('Ruhi Institute');
    });

    it('should not be empty', () => {
      Object.values(bahaiTextCategoryLabels).forEach(label => {
        expect(label.length).toBeGreaterThan(0);
      });
    });
  });

  describe('prayerCategorySlug', () => {
    it('should convert tag names to slugs', () => {
      expect(prayerCategorySlug('Healing')).toBe('prayer-healing');
      expect(prayerCategorySlug('Aid and Assistance')).toBe('prayer-aid-and-assistance');
      expect(prayerCategorySlug('The Fast')).toBe('prayer-the-fast');
    });

    it('should handle special characters and whitespace', () => {
      expect(prayerCategorySlug('PRAYER-HEALING')).toBe('prayer-prayer-healing');
      expect(prayerCategorySlug('  Healing  ')).toBe('prayer-healing');
      expect(prayerCategorySlug('Healing!!!')).toBe('prayer-healing');
      expect(prayerCategorySlug('Healing & Comfort')).toBe('prayer-healing-comfort');
    });

    it('should handle empty strings', () => {
      expect(prayerCategorySlug('')).toBe('prayer-');
    });

    it('should convert to lowercase', () => {
      expect(prayerCategorySlug('HEALING')).toBe('prayer-healing');
      expect(prayerCategorySlug('HeAlInG')).toBe('prayer-healing');
    });
  });

  describe('bahaiTextIdToFileId', () => {
    it('should convert book ID and language to file ID', () => {
      expect(bahaiTextIdToFileId('hidden-words', 'en')).toBe('markdown_bahai-hidden-words-en');
      expect(bahaiTextIdToFileId('kitab_iqan', 'en')).toBe('markdown_bahai-kitab-iqan-en');
    });

    it('should replace underscores with hyphens', () => {
      expect(bahaiTextIdToFileId('book_with_underscores', 'en')).toBe('markdown_bahai-book-with-underscores-en');
    });

    it('should handle different languages', () => {
      expect(bahaiTextIdToFileId('hidden-words', 'es')).toBe('markdown_bahai-hidden-words-es');
      expect(bahaiTextIdToFileId('hidden-words', 'fr')).toBe('markdown_bahai-hidden-words-fr');
    });
  });

  describe('fileIdToBahaiBookId', () => {
    it('should extract book ID and language from file ID', () => {
      const result = fileIdToBahaiBookId('markdown_bahai-hidden-words-en');
      expect(result.bookId).toBe('hidden-words');
      expect(result.language).toBe('en');
    });

    it('should handle book IDs with hyphens', () => {
      const result = fileIdToBahaiBookId('markdown_bahai-kitab-i-aqdas-en');
      expect(result.bookId).toBe('kitab-i-aqdas');
      expect(result.language).toBe('en');
    });

    it('should handle complex book IDs', () => {
      const result = fileIdToBahaiBookId('markdown_bahai-some-complex-book-id_es');
      expect(result.bookId).toBe('some-complex-book');
      expect(result.language).toBe('id_es');
    });

    it('should round-trip with bahaiTextIdToFileId', () => {
      const originalBookId = 'hidden-words';
      const originalLanguage = 'en';
      const fileId = bahaiTextIdToFileId(originalBookId, originalLanguage);
      const extracted = fileIdToBahaiBookId(fileId);
      expect(extracted.bookId).toBe(originalBookId);
      expect(extracted.language).toBe(originalLanguage);
    });

    it('should handle edge case with multiple dashes', () => {
      const result = fileIdToBahaiBookId('markdown_bahai-a-b-c-d-en');
      expect(result.bookId).toBe('a-b-c-d');
      expect(result.language).toBe('en');
    });
  });

  describe('bahaiPrayerCategories', () => {
    it('should be an array', () => {
      expect(Array.isArray(bahaiPrayerCategories)).toBe(true);
    });

    it('should have multiple categories', () => {
      expect(bahaiPrayerCategories.length).toBeGreaterThan(50);
    });

    it('should have categories with required properties', () => {
      for (const category of bahaiPrayerCategories) {
        expect(category).toHaveProperty('slug');
        expect(category).toHaveProperty('name');
        expect(typeof category.slug).toBe('string');
        expect(typeof category.name).toBe('string');
      }
    });

    it('should include common categories', () => {
      const slugs = bahaiPrayerCategories.map(c => c.slug);
      expect(slugs).toContain('prayer-healing');
      expect(slugs).toContain('prayer-morning');
      expect(slugs).toContain('prayer-evening');
      expect(slugs).toContain('prayer-guidance');
      expect(slugs).toContain('prayer-protection');
    });

    it('should have valid slugs', () => {
      for (const category of bahaiPrayerCategories) {
        expect(category.slug).toMatch(/^prayer-[a-z0-9-]+$/);
      }
    });

    it('should not have duplicate slugs', () => {
      const slugs = bahaiPrayerCategories.map(c => c.slug);
      const uniqueSlugs = new Set(slugs);
      expect(uniqueSlugs.size).toBe(slugs.length);
    });
  });

  describe('bahaiPrayerCategoryMap', () => {
    it('should be a Map', () => {
      expect(bahaiPrayerCategoryMap).toBeInstanceOf(Map);
    });

    it('should have same size as categories array', () => {
      expect(bahaiPrayerCategoryMap.size).toBe(bahaiPrayerCategories.length);
    });

    it('should map slugs to names correctly', () => {
      for (const category of bahaiPrayerCategories) {
        expect(bahaiPrayerCategoryMap.get(category.slug)).toBe(category.name);
      }
    });

    it('should support lookups', () => {
      expect(bahaiPrayerCategoryMap.get('prayer-healing')).toBe('Healing');
      expect(bahaiPrayerCategoryMap.get('prayer-unity')).toBe('Unity');
    });
  });

  describe('BAHAI_PRAYER_TAG', () => {
    it('should be defined', () => {
      expect(BAHAI_PRAYER_TAG).toBe('bahai-prayer');
    });

    it('should be used to distinguish prayer files', () => {
      expect(BAHAI_PRAYER_TAG).toContain('bahai');
      expect(BAHAI_PRAYER_TAG).toContain('prayer');
    });
  });
});