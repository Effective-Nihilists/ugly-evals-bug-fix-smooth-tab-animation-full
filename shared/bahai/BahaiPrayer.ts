// --- Bahai Prayer Categories ---

export interface BahaiPrayerCategory {
  slug: string; // Tag used on file fragments, e.g., 'prayer-healing'
  name: string; // Display name, e.g., 'Healing'
}

/** Normalize an API tag name to a slug for use as a fragment tag */
export function prayerCategorySlug(tagName: string): string {
  return (
    'prayer-' +
    tagName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/-+$/, '')
      .replace(/^-+/, '')
  );
}

/** The 'bahai-prayer' tag distinguishes individual prayer files from regular texts */
export const BAHAI_PRAYER_TAG = 'bahai-prayer';

/**
 * All prayer categories derived from the bahaiprayers.net API Tags.
 * Each prayer file is tagged with the slugified category name(s).
 */
export const bahaiPrayerCategories: BahaiPrayerCategory[] = [
  { slug: 'prayer-aid-and-assistance', name: 'Aid and Assistance' },
  { slug: 'prayer-america', name: 'America' },
  {
    slug: 'prayer-ascension-of-bah-u-ll-h',
    name: "Ascension of Bah\u00e1'u'll\u00e1h",
  },
  {
    slug: 'prayer-birth-of-bah-u-ll-h',
    name: "Birth of Bah\u00e1'u'll\u00e1h",
  },
  { slug: 'prayer-birth-of-the-b-b', name: 'Birth of The B\u00e1b' },
  { slug: 'prayer-canada', name: 'Canada' },
  { slug: 'prayer-children', name: 'Children' },
  {
    slug: 'prayer-declaration-of-the-b-b',
    name: 'Declaration of the B\u00e1b',
  },
  { slug: 'prayer-departed', name: 'Departed' },
  { slug: 'prayer-detachment', name: 'Detachment' },
  { slug: 'prayer-enlightenment', name: 'Enlightenment' },
  { slug: 'prayer-evening', name: 'Evening' },
  { slug: 'prayer-families', name: 'Families' },
  { slug: 'prayer-fire-tablet', name: 'Fire Tablet' },
  { slug: 'prayer-firmness-in-the-covenant', name: 'Firmness in the Covenant' },
  { slug: 'prayer-forgiveness', name: 'Forgiveness' },
  { slug: 'prayer-fund', name: 'Fund' },
  { slug: 'prayer-gatherings', name: 'Gatherings' },
  { slug: 'prayer-guidance', name: 'Guidance' },
  { slug: 'prayer-hands-of-the-cause', name: 'Hands of the Cause' },
  { slug: 'prayer-healing', name: 'Healing' },
  { slug: 'prayer-humanity', name: 'Humanity' },
  { slug: 'prayer-huq-qu-ll-h', name: "Huq\u00faqu'll\u00e1h" },
  { slug: 'prayer-intercalary-days', name: 'Intercalary Days' },
  { slug: 'prayer-journey', name: 'Journey' },
  { slug: 'prayer-justice', name: 'Justice' },
  { slug: 'prayer-long-obligatory-prayer', name: 'Long Obligatory Prayer' },
  { slug: 'prayer-marriage', name: 'Marriage' },
  { slug: 'prayer-martyrdom-of-the-b-b', name: 'Martyrdom of the B\u00e1b' },
  {
    slug: 'prayer-martyrs-and-their-families',
    name: 'Martyrs and their families',
  },
  { slug: 'prayer-medium-obligatory-prayer', name: 'Medium Obligatory Prayer' },
  { slug: 'prayer-morning', name: 'Morning' },
  { slug: 'prayer-naw-r-z', name: 'Naw-R\u00faz' },
  { slug: 'prayer-nearness-to-god', name: 'Nearness to God' },
  { slug: 'prayer-praise-and-gratitude', name: 'Praise and Gratitude' },
  { slug: 'prayer-protection', name: 'Protection' },
  { slug: 'prayer-ridv-n', name: 'Ridv\u00e1n' },
  { slug: 'prayer-sacrifice', name: 'Sacrifice' },
  { slug: 'prayer-service', name: 'Service' },
  { slug: 'prayer-short-obligatory-prayer', name: 'Short Obligatory Prayer' },
  { slug: 'prayer-spiritual-assembly', name: 'Spiritual Assembly' },
  { slug: 'prayer-spiritual-growth', name: 'Spiritual Growth' },
  { slug: 'prayer-steadfastness', name: 'Steadfastness' },
  { slug: 'prayer-tablet-of-ahmad', name: 'Tablet of Ahmad' },
  {
    slug: 'prayer-tablet-of-the-holy-mariner',
    name: 'Tablet of the Holy Mariner',
  },
  { slug: 'prayer-tablets-of-visitation', name: 'Tablets of Visitation' },
  {
    slug: 'prayer-tablets-of-the-divine-plan',
    name: 'Tablets of the Divine Plan',
  },
  { slug: 'prayer-teaching', name: 'Teaching' },
  { slug: 'prayer-tests-and-difficulties', name: 'Tests and Difficulties' },
  { slug: 'prayer-the-fast', name: 'The Fast' },
  { slug: 'prayer-triumph-of-the-cause', name: 'Triumph of the Cause' },
  { slug: 'prayer-trust-in-god', name: 'Trust in God' },
  { slug: 'prayer-unity', name: 'Unity' },
  { slug: 'prayer-women', name: 'Women' },
  { slug: 'prayer-youth', name: 'Youth' },
];

/** Map from slug to display name for quick lookups */
export const bahaiPrayerCategoryMap = new Map<string, string>(
  bahaiPrayerCategories.map((c) => [c.slug, c.name]),
);
