/* eslint-disable @typescript-eslint/no-unused-vars */
// Coverage exempt: generated/config-only file with no runtime logic
import { defineStrings } from 'ugly-app/shared';

/** All string keys used by this app */
export type AppStringTable = Record<string, string>;

export type AppLang = 'en';

export const stringsDef = defineStrings<AppStringTable, AppLang>({
  defaultLang: 'en',
  langs: ['en'] as const,
});
