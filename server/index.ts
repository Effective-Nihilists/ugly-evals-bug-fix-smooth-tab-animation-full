import {
  createApp,
  createUserHelper,
  type AppConfigurator,
  type RequestHandlers,
} from 'ugly-app';
import type { CronHandlers } from 'ugly-app/shared';
import { dbDefaults } from 'ugly-app/shared';
import { nanoid } from 'nanoid';
import { messages, requests } from '../shared/api';
import type { BahaiFastAlarmSettings, BahaiTextBookmark, User } from '../shared/collections';
import { collections } from '../shared/collections';
import { cronTasks } from '../shared/cron';
import { experiments } from '../shared/experiments';
import { pages } from '../shared/pages';
import { getSunTimes } from '../shared/bahai/SunCalc';
import { fileSearch, type FileSearchOptions } from './fileSearch';
import {
  isBahaiFastDay,
  getBahaiFastDayNumber,
  getBahaiFastDaysRemaining,
  getDaysUntilFast,
} from '../shared/bahai/BahaiFast';

const userHelper = createUserHelper<User>(collections.user);

const cronHandlers: CronHandlers<typeof cronTasks> = {
  dailyCleanup: async () => {
    await Promise.resolve();
    console.log('[Cron] dailyCleanup: ran');
  },
};

// eslint-disable-next-line @typescript-eslint/no-unsafe-return
let _app: { db: object };
const getDb = () => _app.db as Parameters<typeof fileSearch>[1] & {
  setDoc: (col: unknown, doc: unknown) => Promise<void>;
  deleteDoc: (col: unknown, id: string) => Promise<void>;
  getDoc: (col: unknown, id: string) => Promise<unknown>;
  getDocs: (col: unknown, filter: unknown, opts?: unknown) => Promise<unknown[]>;
  deleteQuery: (col: unknown, filter: unknown) => Promise<void>;
};

const app = createApp(
  { requests, messages },
  {
    bahaiTextBookmarkCreate: async (userId, input) => {
      const bookmark: BahaiTextBookmark = {
        _id: nanoid(),
        userPrivateId: userId,
        fileId: input.fileId,
        charStart: input.charStart,
        charEnd: input.charEnd,
        text: input.text,
        fileTitle: input.fileTitle,
        author: input.author,
        note: '',
        ...dbDefaults(),
      };
      await getDb().setDoc(collections.bahaiTextBookmark, bookmark);
      return {
        id: bookmark._id,
        userPrivateId: bookmark.userPrivateId,
        fileId: bookmark.fileId,
        charStart: bookmark.charStart,
        charEnd: bookmark.charEnd,
        text: bookmark.text,
        fileTitle: bookmark.fileTitle,
        author: bookmark.author,
        note: bookmark.note,
      };
    },

    bahaiTextBookmarkDelete: async (_userId, { bookmarkId }) => {
      await getDb().deleteDoc(collections.bahaiTextBookmark, bookmarkId);
      return {};
    },

    bahaiTextBookmarkList: async (userId) => {
      const bookmarks = await getDb().getDocs(
        collections.bahaiTextBookmark,
        { userPrivateId: userId },
        { sort: { created: -1 }, limit: 500 },
      ) as BahaiTextBookmark[];
      return {
        bookmarks: bookmarks.map((b) => ({
          id: b._id,
          userPrivateId: b.userPrivateId,
          fileId: b.fileId,
          charStart: b.charStart,
          charEnd: b.charEnd,
          text: b.text,
          fileTitle: b.fileTitle,
          author: b.author,
          note: b.note,
        })),
      };
    },

    bahaiFastAlarmSettingsGet: async (userId) => {
      const settings = await getDb().getDoc(
        collections.bahaiFastAlarmSettings,
        userId,
      ) as BahaiFastAlarmSettings | null;
      return {
        settings: settings
          ? {
              userPrivateId: settings.userPrivateId,
              enabled: settings.enabled,
              sunriseEnabled: settings.sunriseEnabled,
              sunsetEnabled: settings.sunsetEnabled,
              minutesBeforeSunrise: settings.minutesBeforeSunrise,
              minutesBeforeSunset: settings.minutesBeforeSunset,
              dailyPrayerType: settings.dailyPrayerType,
              shortPrayerTime: settings.shortPrayerTime,
              mediumPrayerTime1: settings.mediumPrayerTime1,
              mediumPrayerTime2: settings.mediumPrayerTime2,
              mediumPrayerTime3: settings.mediumPrayerTime3,
              longPrayerTime: settings.longPrayerTime,
            }
          : null,
      };
    },

    bahaiFastAlarmSettingsSet: async (userId, input) => {
      const existing = await getDb().getDoc(
        collections.bahaiFastAlarmSettings,
        userId,
      ) as BahaiFastAlarmSettings | null;
      const now = new Date();

      const settings: BahaiFastAlarmSettings = {
        _id: userId,
        version: (existing?.version ?? 0) + 1,
        created: existing?.created ?? now,
        updated: now,
        userPrivateId: userId,
        enabled: input.enabled,
        sunriseEnabled: input.sunriseEnabled,
        sunsetEnabled: input.sunsetEnabled,
        minutesBeforeSunrise: input.minutesBeforeSunrise,
        minutesBeforeSunset: input.minutesBeforeSunset,
        dailyPrayerType: input.dailyPrayerType,
        shortPrayerTime: input.shortPrayerTime,
        mediumPrayerTime1: input.mediumPrayerTime1,
        mediumPrayerTime2: input.mediumPrayerTime2,
        mediumPrayerTime3: input.mediumPrayerTime3,
        longPrayerTime: input.longPrayerTime,
      };

      await getDb().setDoc(collections.bahaiFastAlarmSettings, settings);

      return {
        userPrivateId: settings.userPrivateId,
        enabled: settings.enabled,
        sunriseEnabled: settings.sunriseEnabled,
        sunsetEnabled: settings.sunsetEnabled,
        minutesBeforeSunrise: settings.minutesBeforeSunrise,
        minutesBeforeSunset: settings.minutesBeforeSunset,
        dailyPrayerType: settings.dailyPrayerType,
        shortPrayerTime: settings.shortPrayerTime,
        mediumPrayerTime1: settings.mediumPrayerTime1,
        mediumPrayerTime2: settings.mediumPrayerTime2,
        mediumPrayerTime3: settings.mediumPrayerTime3,
        longPrayerTime: settings.longPrayerTime,
      };
    },

    bahaiFastSunTimes: async (_userId, input) => {
      const parts = input.date.split('-');
      const date = new Date(
        Date.UTC(
          parseInt(parts[0] ?? '0', 10),
          parseInt(parts[1] ?? '1', 10) - 1,
          parseInt(parts[2] ?? '1', 10),
        ),
      );

      const sunTimes = getSunTimes(date, input.latitude, input.longitude);

      return {
        sunrise: sunTimes.sunrise.getTime(),
        sunset: sunTimes.sunset.getTime(),
        isFastDay: isBahaiFastDay(date),
        fastDayNumber: getBahaiFastDayNumber(date),
        fastDaysRemaining: getBahaiFastDaysRemaining(date),
        daysUntilFast: getDaysUntilFast(date),
      };
    },

    bahaiReset: async (userId) => {
      await getDb().deleteQuery(collections.bahaiTextBookmark, { userPrivateId: userId });
      await getDb().deleteQuery(collections.bahaiFastAlarmSettings, { _id: userId });
      return {};
    },

    bahaiFileSearch: (_userId, input) => {
      const opts: FileSearchOptions = {
        mode: input.mode,
        query: input.query,
        tags: input.tags ?? [],
        limit: input.limit ?? 10,
      };
        // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
        return fileSearch(opts, getDb() as Parameters<typeof fileSearch>[1]);
    },

    bahaiAiChat: async (_userId, input) => {
      const { getBahaiCalendarContext } = await import('../shared/bahai/BahaiCalendar');

      // Search for relevant passages to include as context
      let searchContext = '';
      try {
        const searchResult = await fileSearch({ mode: 'text', query: input.text, tags: [], limit: 3 }, getDb());
        if (searchResult.results.length > 0) {
          searchContext = '\n\nRELEVANT PASSAGES FROM THE WRITINGS:\n' +
            searchResult.results.map((r, i) => `[${i + 1}] ${r.text}`).join('\n\n');
        }
      } catch { /* search failed, continue without context */ }

      const systemPrompt =
        "You are a Baha'i Research Assistant with deep knowledge of the sacred texts " +
        "(Baha'u'llah, The Bab, 'Abdu'l-Baha, Shoghi Effendi, and the Universal House of Justice).\n\n" +
        `CALENDAR CONTEXT:\n${getBahaiCalendarContext(new Date())}\n\n` +
        'When quoting, use blockquotes (>) with exact text. Always provide thoughtful, substantive answers. ' +
        'If relevant passages are provided below, reference them in your response.\n' +
        searchContext;

       
      const { uglyBotRequest } = await import('ugly-app');
       
      const data = await uglyBotRequest('textGen', {
        model: 'gemini_2_5_flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: input.text },
        ],
        options: { maxTokens: 1024 },
      });

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const responseText = (data as any)?.message?.content ?? (data as any)?.content ?? (data as any)?.text ?? '';
      if (!responseText) {
        console.error('[bahaiAiChat] Empty response from textGen:', JSON.stringify(data));
      }

      return {
        text: responseText ?? 'I apologize, but I was unable to generate a response. Please try rephrasing your question.',
        conversationId: input.conversationId,
      };
    },
  } satisfies RequestHandlers<typeof requests>,
  collections,
  (configurator: AppConfigurator) => {
    configurator.setPages({ pages });
    configurator.setUserHelper(userHelper);
    configurator.setExperiments(experiments);
    configurator.setCronTasks(cronTasks, cronHandlers);
    configurator.setOnUserCreate(async (userId, info, db) => {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      await userHelper.set(db, { _id: userId, ...dbDefaults(), ...info });
    });
  },
);
_app = app;

// eslint-disable-next-line @typescript-eslint/dot-notation
const port = parseInt(process.env['PORT'] ?? '4321');
await app.start(port);
