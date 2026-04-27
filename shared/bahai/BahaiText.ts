import type { InferDocType } from 'ugly-app/shared';
import { BahaiTextBookmarkSchema } from '../collections';

export type BahaiTextSource =
  | 'bahaiprayers'
  | 'bahaiwritings'
  | 'gutenberg'
  | 'sacredtexts'
  | 'bahaiorg'
  | 'bahailibrary'
  | 'bahaiebooks'
  | 'ruhi'
  | 'covenantlibrary'
  | 'holywritings'
  | 'pdfbooks';

export type BahaiAuthor =
  | 'bahaullah'
  | 'bab'
  | 'abdulbaha'
  | 'shoghieffendi'
  | 'uhj'
  | 'other';

export type BahaiTextCategory =
  | 'scripture'
  | 'interpretation'
  | 'prayer'
  | 'guidance'
  | 'history'
  | 'compilation'
  | 'ruhi';

export const bahaiAuthorLabels: Record<BahaiAuthor, string> = {
  bahaullah: "Bahá'u'lláh",
  bab: 'The Báb',
  abdulbaha: "'Abdu'l-Bahá",
  shoghieffendi: 'Shoghi Effendi',
  uhj: 'Universal House of Justice',
  other: 'Other',
};

export const bahaiTextCategoryLabels: Record<BahaiTextCategory, string> = {
  scripture: 'Scripture',
  interpretation: 'Interpretation',
  prayer: 'Prayers',
  guidance: 'Guidance',
  history: 'History',
  compilation: 'Compilations',
  ruhi: 'Ruhi Institute',
};

export interface BahaiTextRaw {
  id: string;
  createdAt: number;
  updatedAt: number;
  // id: `${source}_${bookId}_${language}`
  source: BahaiTextSource;
  bookId: string;
  language: string;
  title: string;
  author: string;
  contentRaw: string;
  contentFormat: 'html' | 'json' | 'text';
  downloadedAt: number;
  sha256: string;
}

// --- Passage Bookmarks ---

export type BahaiTextBookmark = InferDocType<typeof BahaiTextBookmarkSchema>;

export interface BahaiTextBookmarkCreateInput {
  fileId: string;
  charStart: number;
  charEnd: number;
  text: string;
  fileTitle: string;
  author: string;
}

export interface BahaiTextBookmarkDeleteInput {
  bookmarkId: string;
}

export type BahaiResetInput = Record<string, never>;
export type BahaiResetOutput = Record<string, never>;

// --- Function Types ---

export type BahaiFunctionsT =
  | 'bahaiTextBookmarkCreate'
  | 'bahaiTextBookmarkDelete'
  | 'bahaiTextBookmarkList'
  | 'bahaiFastAlarmSettingsGet'
  | 'bahaiFastAlarmSettingsSet'
  | 'bahaiFastSunTimes'
  | 'bahaiReset';

// --- ID conversion helpers ---

export function bahaiTextIdToFileId(bookId: string, language: string): string {
  return `markdown_bahai-${bookId.replace(/_/g, '-')}-${language}`;
}

export function fileIdToBahaiBookId(fileId: string): {
  bookId: string;
  language: string;
} {
  // fileId format: markdown_bahai-{bookId}-{language}
  const withoutPrefix = fileId.replace('markdown_bahai-', '');
  const lastDash = withoutPrefix.lastIndexOf('-');
  const bookId = withoutPrefix.substring(0, lastDash);
  const language = withoutPrefix.substring(lastDash + 1);
  return { bookId, language };
}
