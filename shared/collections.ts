import { z } from 'zod';
import type { InferDocType } from 'ugly-app/shared';
import { defineCollections, UserBaseSchema } from 'ugly-app/shared';

// ─── Schemas & Types ─────────────────────────────────────────────────────────

export const UserSchema = UserBaseSchema.extend({});
export type User = InferDocType<typeof UserSchema>;

export const BahaiTextBookmarkSchema = z.object({
  userPrivateId: z.string(),
  fileId: z.string(),
  charStart: z.number(),
  charEnd: z.number(),
  text: z.string(),
  fileTitle: z.string(),
  author: z.string(),
  note: z.string(),
});
export type BahaiTextBookmark = InferDocType<typeof BahaiTextBookmarkSchema>;

export const BahaiFastAlarmSettingsSchema = z.object({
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
});
export type BahaiFastAlarmSettings = InferDocType<typeof BahaiFastAlarmSettingsSchema>;

export const FileSchema = z.object({
  type: z.string(),
  title: z.string(),
  markdown: z.string().optional(),
  text: z.string().nullable().optional(),
  lang: z.string().optional(),
  tags: z.array(z.string()).optional(),
  userId: z.string(),
  communityOwnerIds: z.array(z.string()).optional(),
  bookMetadata: z.object({
    bookId: z.string(),
    authorId: z.string(),
    category: z.string(),
    source: z.string(),
    embeddingStatus: z.string().optional(),
  }).optional(),
});
export type File = InferDocType<typeof FileSchema>;

export const FileFragmentSchema = z.object({
  fileId: z.string(),
  chunkIndex: z.number(),
  text: z.string(),
  embedding: z.array(z.number()).optional(),
  tags: z.array(z.string()).optional(),
  charStart: z.number(),
  charEnd: z.number(),
});
export type FileFragment = InferDocType<typeof FileFragmentSchema>;

// --- Collections ---
export const collections = defineCollections({
  user: {
    schema: UserSchema,
    meta: { cache: true, trackable: false, public: false, cascadeFrom: null },
  },
  bahaiTextBookmark: {
    schema: BahaiTextBookmarkSchema,
    meta: { cache: false, trackable: true, public: false, cascadeFrom: null, trackKeys: ['userPrivateId'] },
  },
  bahaiFastAlarmSettings: {
    schema: BahaiFastAlarmSettingsSchema,
    meta: { cache: false, trackable: false, public: false, cascadeFrom: null },
  },
  file: {
    schema: FileSchema,
    meta: { cache: true, trackable: true, public: true, cascadeFrom: null },
  },
  fileFragment: {
    schema: FileFragmentSchema,
    meta: { cache: false, trackable: false, public: true, cascadeFrom: 'file' },
  },
});

export type AppCollections = typeof collections;
