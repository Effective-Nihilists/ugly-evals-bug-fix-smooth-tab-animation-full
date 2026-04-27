import { authReq, defineMessages, defineRequests, frameworkMessages, frameworkRequests, z } from 'ugly-app/shared';

export const requests = defineRequests({
  bahaiTextBookmarkCreate: authReq({
    input: z.object({
      fileId: z.string(),
      charStart: z.number(),
      charEnd: z.number(),
      text: z.string(),
      fileTitle: z.string(),
      author: z.string(),
    }),
    output: z.object({
      id: z.string(),
      userPrivateId: z.string(),
      fileId: z.string(),
      charStart: z.number(),
      charEnd: z.number(),
      text: z.string(),
      fileTitle: z.string(),
      author: z.string(),
      note: z.string(),
    }),
  }),

  bahaiTextBookmarkDelete: authReq({
    input: z.object({ bookmarkId: z.string() }),
    output: z.object({}),
  }),

  bahaiTextBookmarkList: authReq({
    input: z.object({}),
    output: z.object({
      bookmarks: z.array(z.object({
        id: z.string(),
        userPrivateId: z.string(),
        fileId: z.string(),
        charStart: z.number(),
        charEnd: z.number(),
        text: z.string(),
        fileTitle: z.string(),
        author: z.string(),
        note: z.string(),
      })),
    }),
  }),

  bahaiFastAlarmSettingsGet: authReq({
    input: z.object({}),
    output: z.object({
      settings: z.object({
        userPrivateId: z.string(),
        enabled: z.boolean(),
        sunriseEnabled: z.boolean(),
        sunsetEnabled: z.boolean(),
        minutesBeforeSunrise: z.number(),
        minutesBeforeSunset: z.number(),
        dailyPrayerType: z.enum(['none', 'short', 'medium', 'long']),
        shortPrayerTime: z.string(),
        mediumPrayerTime1: z.string(),
        mediumPrayerTime2: z.string(),
        mediumPrayerTime3: z.string(),
        longPrayerTime: z.string(),
      }).nullable(),
    }),
  }),

  bahaiFastAlarmSettingsSet: authReq({
    input: z.object({
      enabled: z.boolean(),
      sunriseEnabled: z.boolean(),
      sunsetEnabled: z.boolean(),
      minutesBeforeSunrise: z.number(),
      minutesBeforeSunset: z.number(),
      dailyPrayerType: z.enum(['none', 'short', 'medium', 'long']),
      shortPrayerTime: z.string(),
      mediumPrayerTime1: z.string(),
      mediumPrayerTime2: z.string(),
      mediumPrayerTime3: z.string(),
      longPrayerTime: z.string(),
    }),
    output: z.object({
      userPrivateId: z.string(),
      enabled: z.boolean(),
      sunriseEnabled: z.boolean(),
      sunsetEnabled: z.boolean(),
      minutesBeforeSunrise: z.number(),
      minutesBeforeSunset: z.number(),
      dailyPrayerType: z.enum(['none', 'short', 'medium', 'long']),
      shortPrayerTime: z.string(),
      mediumPrayerTime1: z.string(),
      mediumPrayerTime2: z.string(),
      mediumPrayerTime3: z.string(),
      longPrayerTime: z.string(),
    }),
  }),

  bahaiFastSunTimes: authReq({
    input: z.object({
      latitude: z.number(),
      longitude: z.number(),
      date: z.string(),
    }),
    output: z.object({
      sunrise: z.number(),
      sunset: z.number(),
      isFastDay: z.boolean(),
      fastDayNumber: z.number().nullable(),
      fastDaysRemaining: z.number().nullable(),
      daysUntilFast: z.number(),
    }),
  }),

  bahaiReset: authReq({
    input: z.object({}),
    output: z.object({}),
  }),

  // File search — used by prayers and research pages
  bahaiFileSearch: authReq({
    input: z.object({
      mode: z.enum(['semantic', 'text']),
      query: z.string(),
      tags: z.array(z.string()).optional(),
      limit: z.number().optional(),
    }),
    output: z.object({
      results: z.array(z.object({
        text: z.string(),
        score: z.number(),
        tags: z.array(z.string()),
        fileId: z.string(),
        charStart: z.number(),
        charEnd: z.number(),
      })),
      hasMore: z.boolean(),
    }),
  }),

  // AI chat — sends a message and returns the AI response
  bahaiAiChat: authReq({
    input: z.object({
      conversationId: z.string(),
      text: z.string(),
    }),
    output: z.object({
      text: z.string(),
      conversationId: z.string(),
    }),
  }),
});

export const messages = defineMessages({});

export type { authReq };

export interface AppRegistry {
  requests: typeof frameworkRequests & typeof requests;
  messages: typeof frameworkMessages & typeof messages;
}
