import { lazyPage } from 'ugly-app/client';
import type { PageMap } from 'ugly-app/shared';
import type { AppPages } from '../shared/pages';

// ─── Page Map ─────────────────────────────────────────────────────────────────
// Maps every route key defined in shared/pages.ts to a lazy-loaded component.
export const allPages = {
  ['']: lazyPage(() => import('./pages/BahaiHomePageInternal')),
  ['home']: lazyPage(() => import('./pages/BahaiHomePageInternal')),
  ['prayers']: lazyPage(() => import('./pages/BahaiPrayersPageInternal')),
  ['assistant']: lazyPage(() => import('./pages/BahaiAssistantPageInternal')),
  ['bookmarks']: lazyPage(() => import('./pages/BahaiBookmarksPageInternal')),
  ['settings']: lazyPage(() => import('./pages/BahaiSettingsPageInternal')),
  ['research']: lazyPage(() => import('./pages/BahaiResearchPageInternal')),
  ['file']: lazyPage(() => import('./pages/BahaiTextViewerPage')),
} satisfies PageMap<AppPages>;
