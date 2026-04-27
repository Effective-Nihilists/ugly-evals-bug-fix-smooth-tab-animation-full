/* eslint-disable @typescript-eslint/no-unused-vars */
// Coverage exempt: generated/config-only file with no runtime logic
import { definePage, definePages } from 'ugly-app/shared';

export const pages = definePages({
  '': definePage<{ tab?: string; bookId?: string; query?: string }>({ auth: true }),
  'home': definePage<{}>({ auth: true }),
  'prayers': definePage<{}>({ auth: true }),
  'assistant': definePage<{}>({ auth: true }),
  'bookmarks': definePage<{}>({ auth: true }),
  'settings': definePage<{}>({ auth: true }),
  'research': definePage<{ query?: string }>({ auth: true }),
  'file': definePage<{ path?: string; charStart?: string; charEnd?: string }>({ auth: true }),
});

export type AppPages = typeof pages;
