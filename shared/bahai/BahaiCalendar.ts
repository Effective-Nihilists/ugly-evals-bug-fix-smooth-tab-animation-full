/**
 * Bahai Calendar helpers for the Research Assistant.
 *
 * The Bahai (Badi) calendar has 19 months of 19 days each, plus
 * Ayyam-i-Ha (intercalary days) before the last month (Ala/Loftiness).
 * The year starts at Naw-Ruz (March 20).
 *
 * Approximate Gregorian start dates are used here; the exact dates can shift
 * by +/- 1 day depending on the vernal equinox.
 */

export interface BahaiMonth {
  name: string; // English transliteration
  meaning: string; // English translation
  startMonth: number; // Gregorian month (1-12)
  startDay: number; // Gregorian day
}

/** The 19 months of the Bahai calendar with approximate Gregorian start dates. */
export const BAHAI_MONTHS: BahaiMonth[] = [
  { name: 'Baha', meaning: 'Splendour', startMonth: 3, startDay: 20 },
  { name: 'Jalal', meaning: 'Glory', startMonth: 4, startDay: 8 },
  { name: 'Jamal', meaning: 'Beauty', startMonth: 4, startDay: 27 },
  { name: 'Azamat', meaning: 'Grandeur', startMonth: 5, startDay: 16 },
  { name: 'Nur', meaning: 'Light', startMonth: 6, startDay: 4 },
  { name: 'Rahmat', meaning: 'Mercy', startMonth: 6, startDay: 23 },
  { name: 'Kalimat', meaning: 'Words', startMonth: 7, startDay: 12 },
  { name: 'Kamal', meaning: 'Perfection', startMonth: 7, startDay: 31 },
  { name: 'Asma', meaning: 'Names', startMonth: 8, startDay: 19 },
  { name: 'Izzat', meaning: 'Might', startMonth: 9, startDay: 7 },
  { name: 'Mashiyyat', meaning: 'Will', startMonth: 9, startDay: 26 },
  { name: 'Ilm', meaning: 'Knowledge', startMonth: 10, startDay: 15 },
  { name: 'Qudrat', meaning: 'Power', startMonth: 11, startDay: 3 },
  { name: 'Qawl', meaning: 'Speech', startMonth: 11, startDay: 22 },
  { name: 'Masail', meaning: 'Questions', startMonth: 12, startDay: 11 },
  { name: 'Sharaf', meaning: 'Honour', startMonth: 12, startDay: 30 },
  { name: 'Sultan', meaning: 'Sovereignty', startMonth: 1, startDay: 18 },
  { name: 'Mulk', meaning: 'Dominion', startMonth: 2, startDay: 6 },
  // Ayyam-i-Ha falls between Mulk and Ala (Feb 25 - Mar 1)
  { name: 'Ala', meaning: 'Loftiness', startMonth: 3, startDay: 2 },
];

export interface BahaiHolyDay {
  name: string;
  month: number; // Gregorian month
  day: number; // Gregorian day
  suspension: boolean; // Whether work is suspended
}

/** Major Bahai holy days with approximate Gregorian dates. */
export const BAHAI_HOLY_DAYS: BahaiHolyDay[] = [
  { name: 'Naw-Ruz (Bahai New Year)', month: 3, day: 20, suspension: true },
  {
    name: 'First Day of Ridvan',
    month: 4,
    day: 20,
    suspension: true,
  },
  {
    name: 'Ninth Day of Ridvan',
    month: 4,
    day: 28,
    suspension: true,
  },
  {
    name: 'Twelfth Day of Ridvan',
    month: 5,
    day: 1,
    suspension: true,
  },
  {
    name: 'Declaration of the Bab',
    month: 5,
    day: 23,
    suspension: true,
  },
  {
    name: 'Ascension of Bahaullah',
    month: 5,
    day: 29,
    suspension: true,
  },
  {
    name: 'Martyrdom of the Bab',
    month: 7,
    day: 9,
    suspension: true,
  },
  {
    name: 'Birth of the Bab',
    month: 10,
    day: 25,
    suspension: true,
  },
  {
    name: 'Birth of Bahaullah',
    month: 10,
    day: 26,
    suspension: true,
  },
  {
    name: 'Day of the Covenant',
    month: 11,
    day: 25,
    suspension: false,
  },
  {
    name: 'Ascension of Abdul-Baha',
    month: 11,
    day: 28,
    suspension: false,
  },
];

/**
 * Get the current Bahai month for a given date.
 * Returns the month whose Feast day is closest (on or before the date).
 */
export function getCurrentBahaiMonth(date: Date): BahaiMonth {
  // Naw-Ruz (March 20) is the start of the Bahai year
  const m = date.getUTCMonth() + 1;
  const d = date.getUTCDate();
  
  // If before March 20, we're in the last month (Ala) of the previous year
  if (m < 3 || (m === 3 && d < 20)) {
    return BAHAI_MONTHS[BAHAI_MONTHS.length - 1]!; // Ala
  }

  // On or after March 20, find the most recent month that started in the current year
  // Exclude months that start before March 20 (they belong to previous Bahai year)
  let current = BAHAI_MONTHS[0]!; // Default to Baha
  for (const month of BAHAI_MONTHS) {
    // Skip months that start before March 20 (previous year's months)
    if (month.startMonth < 3 || (month.startMonth === 3 && month.startDay < 20)) {
      continue;
    }
    const monthDate = new Date(Date.UTC(date.getUTCFullYear(), month.startMonth - 1, month.startDay));
    if (monthDate.getTime() <= date.getTime()) {
      current = month;
    }
  }

  return current;
}

/**
 * Get upcoming Bahai holy days within the next N days.
 */
export function getUpcomingHolyDays(
  date: Date,
  withinDays: number,
): BahaiHolyDay[] {
  const results: BahaiHolyDay[] = [];
  const now = date.getTime();
  const cutoff = now + withinDays * 24 * 60 * 60 * 1000;

  for (const holy of BAHAI_HOLY_DAYS) {
    // Check this year and next year
    for (const yearOffset of [0, 1]) {
      const year = date.getUTCFullYear() + yearOffset;
      const holyDate = new Date(
        Date.UTC(year, holy.month - 1, holy.day),
      ).getTime();
      if (holyDate >= now && holyDate <= cutoff) {
        results.push(holy);
        break;
      }
    }
  }

  return results;
}

/**
 * Get the next upcoming Feast (first day of a Bahai month).
 */
export function getNextFeast(
  date: Date,
): { month: BahaiMonth; date: Date } | null {
  const m = date.getUTCMonth() + 1;
  const d = date.getUTCDate();
  const dayOfYear = m * 100 + d;

  // Find first month that hasn't started yet
  for (const month of BAHAI_MONTHS) {
    const monthStart = month.startMonth * 100 + month.startDay;
    if (monthStart > dayOfYear) {
      return {
        month,
        date: new Date(
          Date.UTC(date.getUTCFullYear(), month.startMonth - 1, month.startDay),
        ),
      };
    }
  }

  // Wrap to first month of next year (Baha)
  const first = BAHAI_MONTHS[0]!;
  return {
    month: first,
    date: new Date(
      Date.UTC(date.getUTCFullYear() + 1, first.startMonth - 1, first.startDay),
    ),
  };
}

/**
 * Build a calendar context string for the Bahai Research Assistant.
 */
export function getBahaiCalendarContext(date: Date): string {
  const currentMonth = getCurrentBahaiMonth(date);
  const nextFeast = getNextFeast(date);
  const upcomingHoly = getUpcomingHolyDays(date, 30);

  const lines: string[] = [];
  lines.push(
    `Current Bahai month: ${currentMonth.name} (${currentMonth.meaning})`,
  );

  if (nextFeast) {
    const y = nextFeast.date.getUTCFullYear();
    const mo = String(nextFeast.date.getUTCMonth() + 1).padStart(2, '0');
    const da = String(nextFeast.date.getUTCDate()).padStart(2, '0');
    const feastDate = `${y}-${mo}-${da}`;
    lines.push(
      `Next Feast: Feast of ${nextFeast.month.name} (${nextFeast.month.meaning}) on ${feastDate}`,
    );
  }

  if (upcomingHoly.length > 0) {
    lines.push(
      `Upcoming holy days: ${upcomingHoly.map((h) => h.name).join(', ')}`,
    );
  }

  return lines.join('\n');
}
