// @ts-nocheck
/* eslint-disable */
// TODO: Fix monolith imports — lifted from monolith, needs adaptation to ugly-app
import { MainPage } from 'client/common/components/MainPage';
import { AuthPageModule } from 'client/common/components/PageFactory';
import { fileSearch } from 'client/frontend/File';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  avSettingsIcon,
  listBulletIcon,
  openExternalIcon,
  squareGridIcon,
} from 'shared/AppIcons';
import { BAHAI_PRAYER_TAG } from 'shared/bahai/BahaiPrayer';
import {
  BahaiAuthor,
  BahaiTextCategory,
  bahaiAuthorLabels,
  bahaiTextCategoryLabels,
} from 'shared/bahai/BahaiText';
import { style } from 'shared/DefaultStyle';
import {
  FileBase,
  FileSearchMode,
  FileSearchResult,
  getFileTarget,
} from 'shared/File';
import { chunkArrayWithExpand, isDefined } from 'shared/Helper';
import { StringTable } from 'shared/lang/StringTable';
import { mdastToPlainText } from 'shared/markdown/MdastParser';
import { getQueryOptional } from 'shared/Notification';
import { getInternalUriForPage } from 'shared/URL';
import { sprintf } from 'sprintf-js';

import { showContentPopup } from '../components/AppContentPopup';

import { ButtonNormal } from '../components/ButtonNormal';
import { FileCell } from '../components/FileList';
import { FileItem } from '../components/FilesPage';
import { Header } from '../components/Header';
import { IconNormal } from '../components/IconNormal';

import { MenuRect } from '../components/Menu';
import { PressableOpacity } from '../components/PressableOpacity';
import { SearchInput } from '../components/SearchInput';

import {
  LayoutTrackWidth,
  Loading,
  ScrollView,
  SelectView,
  SelectViewItem,
  useScrollView,
} from 'ugly-app/client';
import { alertShowError } from '../components/AlertInternal';
import { SettingButton } from '../components/SettingButton';
import { SettingGroup } from '../components/SettingGroup';
import { TextNormal } from '../components/TextNormal';
import { View } from '../components/View';
import useStateRef from '../hooks/useStateRef';
import {
  useGlobal,
  useSocketLoggedIn,
  useStrings,
} from '../provider/GlobalContext';
import { usePageData } from '../provider/PageDataState';

const bahaiAuthorValues: BahaiAuthor[] = [
  'bahaullah',
  'bab',
  'abdulbaha',
  'shoghieffendi',
  'uhj',
  'other',
];

const bahaiCategoryValues: BahaiTextCategory[] = [
  'scripture',
  'interpretation',
  'prayer',
  'guidance',
  'history',
  'compilation',
];

const searchModeValues: FileSearchMode[] = ['semantic', 'text'];

function searchModeToString(
  value: FileSearchMode,
  strings: StringTable,
): string {
  switch (value) {
    case 'semantic':
      return strings.bahaiSearchModeSemantic;
    case 'text':
      return strings.bahaiSearchModeText;
  }
}

type BookViewMode = 'list' | 'grid';

const GRID_COLUMNS = 3;
const GRID_SPACING = 8;

function getAuthorLabel(result: FileSearchResult): string {
  const authorId = result.tags[2] as BahaiAuthor | undefined;
  return isDefined(authorId) ? bahaiAuthorLabels[authorId] ?? authorId : '';
}

function getBookId(result: FileSearchResult): string {
  return result.tags[1] ?? '';
}

function buildBahaiSearchParams(
  authorFilters: BahaiAuthor[],
  categoryFilters: BahaiTextCategory[],
): { tags: string[]; tagGroups?: string[][]; excludeTags: string[] } {
  const tags: string[] = ['bahai'];
  const tagGroups: string[][] = [];
  if (authorFilters.length > 0) {
    tagGroups.push(authorFilters);
  }
  if (categoryFilters.length > 0) {
    tagGroups.push(categoryFilters);
  }
  return {
    tags,
    tagGroups: tagGroups.length > 0 ? tagGroups : undefined,
    excludeTags: [BAHAI_PRAYER_TAG],
  };
}

const PD_QUERY = 'bahaiResearchQuery';
const PD_RESULTS = 'bahaiResearchResults';
const PD_AUTHOR = 'bahaiResearchAuthor';
const PD_CATEGORY = 'bahaiResearchCategory';
const PD_MODE = 'bahaiResearchMode';
const PD_BOOK_IDS = 'bahaiResearchBookIds';
const PD_VIEW_MODE = 'bahaiResearchViewMode';
const PD_SHOW_FILTERS = 'bahaiResearchShowFilters';

function BookSelectPopupContent({
  allBooks,
  initialSelectedIds,
  onSelectionChanged,
}: {
  allBooks: FileBase[];
  initialSelectedIds: string[];
  onSelectionChanged: (ids: string[]) => void;
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>(initialSelectedIds);
  const strings = useStrings();

  const items: SelectViewItem<string>[] = useMemo(
    () =>
      allBooks.map((book) => ({
        value: book._id,
        text: book.title,
        disableLocalization: true,
      })),
    [allBooks],
  );

  const updateSelection = useCallback(
    (ids: string[]) => {
      setSelectedIds(ids);
      onSelectionChanged(ids);
    },
    [onSelectionChanged],
  );

  return (
    <MainPage flex={1}>
      <Header stringKey="bahaiSelectBooks" />
      <View style={{ flex: 1, gap: 8 }}>
        <View
          style={{
            ...style.panelView,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <ButtonNormal
            stringKey="bahaiSelectAll"
            type="default"
            onPress={() => {
              const allIds = allBooks.map((b) => b._id);
              updateSelection(allIds);
            }}
          />
          <ButtonNormal
            stringKey="bahaiDeselectAll"
            type="default"
            onPress={() => {
              updateSelection([]);
            }}
          />
          {selectedIds.length > 0 && (
            <TextNormal
              text={sprintf(
                strings.bahaiSelectedBooksCount,
                selectedIds.length,
              )}
              size="smallNormal"
              style={{ opacity: 0.5 }}
              disableLocalization
            />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <ScrollView>
            <View style={style.panelView}>
              <SelectView
                multiSelect
                items={items}
                value={selectedIds}
                onChange={updateSelection}
                search
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </MainPage>
  );
}

export function TagSelectPopupContent<T extends string>({
  initialSelected,
  allValues,
  labels,
  headerKey,
  countKey,
  onSelectionChanged,
}: {
  initialSelected: T[];
  allValues: T[];
  labels: Record<T, string>;
  headerKey:
    | 'bahaiSelectAuthors'
    | 'bahaiSelectCategories'
    | 'bahaiPrayerSelectAuthors'
    | 'bahaiPrayerSelectCategories';
  countKey:
    | 'bahaiSelectedAuthorsCount'
    | 'bahaiSelectedCategoriesCount'
    | 'bahaiPrayerSelectedAuthorsCount'
    | 'bahaiPrayerSelectedCategoriesCount';
  onSelectionChanged: (values: T[]) => void;
}) {
  const [selected, setSelected] = useState<T[]>(initialSelected);
  const strings = useStrings();

  const items: SelectViewItem<T>[] = useMemo(
    () =>
      allValues.map((value) => ({
        value,
        text: labels[value],
        disableLocalization: true,
      })),
    [allValues, labels],
  );

  const updateSelection = useCallback(
    (values: string[]) => {
      const typed = values as T[];
      setSelected(typed);
      onSelectionChanged(typed);
    },
    [onSelectionChanged],
  );

  return (
    <MainPage flex={1}>
      <Header stringKey={headerKey} />
      <View style={{ flex: 1, gap: 8 }}>
        <View
          style={{
            ...style.panelView,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <ButtonNormal
            stringKey="bahaiSelectAll"
            type="default"
            onPress={() => {
              updateSelection([...allValues]);
            }}
          />
          <ButtonNormal
            stringKey="bahaiDeselectAll"
            type="default"
            onPress={() => {
              updateSelection([]);
            }}
          />
          {selected.length > 0 && (
            <TextNormal
              text={sprintf(strings[countKey], selected.length)}
              size="smallNormal"
              style={{ opacity: 0.5 }}
              disableLocalization
            />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <ScrollView>
            <View style={style.panelView}>
              <SelectView
                multiSelect
                items={items}
                value={selected}
                onChange={updateSelection}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </MainPage>
  );
}

export function BahaiResearchContent({
  bookId,
  initialQuery,
}: {
  bookId?: string | null;
  initialQuery?: string | null;
}) {
  const global = useGlobal();
  const socket = useSocketLoggedIn();
  const scrollView = useScrollView();
  const pageData = usePageData();
  const initializedRef = useRef(false);
  const restoredFromPageDataRef = useRef(false);
  const searchIdRef = useRef(0);
  const loadingMoreRef = useRef(false);
  const queryEmbeddingRef = useRef<number[] | null>(null);
  const resultsLengthRef = useRef(0);
  const [query, setQuery] = useState(initialQuery ?? '');
  const [results, setResults] = useState<FileSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [hasMore, setHasMore, hasMoreRef] = useStateRef(true);
  const [authorFilters, setAuthorFilters] = useState<BahaiAuthor[]>([]);
  const [categoryFilters, setCategoryFilters] = useState<BahaiTextCategory[]>(
    [],
  );
  const [searchMode, setSearchMode] = useState<FileSearchMode>('semantic');
  const [bookFilterIds, setBookFilterIds] = useState<string[]>(
    isDefined(bookId) ? [bookId] : [],
  );
  const [books, setBooks] = useState<FileBase[]>([]);
  const [booksLoading, setBooksLoading] = useState(false);
  const allBooksRef = useRef<FileBase[] | null>(null);
  const bookFilterIdsRef = useRef(bookFilterIds);
  bookFilterIdsRef.current = bookFilterIds;
  const authorFiltersRef = useRef(authorFilters);
  authorFiltersRef.current = authorFilters;
  const categoryFiltersRef = useRef(categoryFilters);
  categoryFiltersRef.current = categoryFilters;
  const [bookViewMode, setBookViewMode] = useState<BookViewMode>('grid');
  const [showFilters, setShowFilters] = useState(false);
  const [gridItemSize, setGridItemSize] = useState({ width: 0, height: 0 });
  const strings = useStrings();

  const gridRows = useMemo(
    () => chunkArrayWithExpand(books, GRID_COLUMNS),
    [books],
  );

  const onGridLayout = useCallback((width: number) => {
    const totalSpacing = GRID_SPACING * (GRID_COLUMNS - 1);
    const availableWidth = width - totalSpacing;
    const itemWidth = availableWidth / GRID_COLUMNS;
    setGridItemSize({ width: itemWidth, height: itemWidth });
  }, []);

  const onBookPress = useCallback(
    (_location: MenuRect, file: FileBase) => {
      const target = getFileTarget({ fileId: file._id });
      global.push(target.page, target.query ?? {});
    },
    [global.push],
  );

  const onBookContextMenu = useCallback(
    (_location: MenuRect, _file: FileBase) => {
      // No context menu for now
    },
    [],
  );

  // Keep resultsLengthRef in sync
  resultsLengthRef.current = results.length;

  // Restore state from pageData on mount
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const savedQuery = getQueryOptional(pageData.data, PD_QUERY);
    const savedResults = getQueryOptional(pageData.data, PD_RESULTS);
    const savedAuthor = getQueryOptional(pageData.data, PD_AUTHOR);
    const savedCategory = getQueryOptional(pageData.data, PD_CATEGORY);
    const savedMode = getQueryOptional(pageData.data, PD_MODE);
    const savedBookIds = getQueryOptional(pageData.data, PD_BOOK_IDS);
    const savedViewMode = getQueryOptional(pageData.data, PD_VIEW_MODE);
    const savedShowFilters = getQueryOptional(pageData.data, PD_SHOW_FILTERS);

    if (isDefined(savedViewMode)) {
      setBookViewMode(savedViewMode as BookViewMode);
    }
    if (isDefined(savedShowFilters)) {
      setShowFilters(savedShowFilters === 'true');
    }

    // If bookId prop is set, use it (coming from navigation)
    // Otherwise restore from pageData
    if (!isDefined(bookId) && isDefined(savedBookIds)) {
      try {
        const parsed = JSON.parse(savedBookIds) as string[];
        if (Array.isArray(parsed)) {
          setBookFilterIds(parsed);
        }
      } catch {
        // Invalid JSON, ignore
      }
    }

    if (isDefined(savedQuery) && savedQuery.length > 0) {
      setQuery(savedQuery);
      setHasSearched(true);
      if (isDefined(savedAuthor)) {
        try {
          const parsed = JSON.parse(savedAuthor) as BahaiAuthor[];
          if (Array.isArray(parsed)) {
            setAuthorFilters(parsed);
          }
        } catch {
          // Legacy single value
          if (savedAuthor !== 'all') {
            setAuthorFilters([savedAuthor as BahaiAuthor]);
          }
        }
      }
      if (isDefined(savedCategory)) {
        try {
          const parsed = JSON.parse(savedCategory) as BahaiTextCategory[];
          if (Array.isArray(parsed)) {
            setCategoryFilters(parsed);
          }
        } catch {
          // Legacy single value
          if (savedCategory !== 'all') {
            setCategoryFilters([savedCategory as BahaiTextCategory]);
          }
        }
      }
      if (isDefined(savedMode)) {
        setSearchMode(savedMode as FileSearchMode);
      }
      if (isDefined(savedResults)) {
        try {
          setResults(JSON.parse(savedResults) as FileSearchResult[]);
          restoredFromPageDataRef.current = true;
        } catch {
          // Invalid JSON, ignore
        }
      }
    }
  }, []);

  // Load all books on mount (needed for book filter dropdown and browsing).
  // Uses localStorage cache with 1-hour TTL to avoid refetching on every mount.
  useEffect(() => {
    if (isDefined(allBooksRef.current)) return;

    const CACHE_KEY = 'bahaiBooks_v2';
    const CACHE_TTL = 60 * 60 * 1000; // 1 hour

    // Try localStorage cache first
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (isDefined(cached)) {
        const parsed = JSON.parse(cached) as {
          ts: number;
          data: FileBase[];
        };
        if (Date.now() - parsed.ts < CACHE_TTL && Array.isArray(parsed.data)) {
          allBooksRef.current = parsed.data;
          setBooks(parsed.data);
          setBooksLoading(false);
          return;
        }
      }
    } catch {
      // Invalid cache, fall through to fetch
    }

    setBooksLoading(true);
    void socket
      .getQuery<FileBase>(
        'file',
        [
          {
            $match: {
              tags: { $in: ['bahai'], $nin: [BAHAI_PRAYER_TAG] },
              type: 'markdown',
            },
          },
          {
            $project: {
              _id: 1,
              title: 1,
              thumbnail: 1,
              type: 1,
              tags: 1,
            },
          },
          { $sort: { title: 1 } },
        ],
        { limit: 1000 },
      )
      .then((result) => {
        allBooksRef.current = result;
        setBooks(result);
        try {
          localStorage.setItem(
            CACHE_KEY,
            JSON.stringify({ ts: Date.now(), data: result }),
          );
        } catch {
          // localStorage full or unavailable, ignore
        }
      })
      .catch((error: unknown) => {
        alertShowError({ global, error });
      })
      .finally(() => {
        setBooksLoading(false);
      });
  }, []);

  // Filter books when query/filters change (only show grid when no search query)
  useEffect(() => {
    if (!initializedRef.current) return;
    if (query.length > 0) {
      setBooks([]);
      return;
    }

    const allBooks = allBooksRef.current;
    if (!isDefined(allBooks)) return;

    let filtered = allBooks;
    if (authorFilters.length > 0) {
      filtered = filtered.filter(
        (book) =>
          isDefined(book.tags) &&
          authorFilters.some((a) => book.tags!.includes(a)),
      );
    }
    if (categoryFilters.length > 0) {
      filtered = filtered.filter(
        (book) =>
          isDefined(book.tags) &&
          categoryFilters.some((c) => book.tags!.includes(c)),
      );
    }
    filtered.sort((a, b) => a.title.localeCompare(b.title));
    setBooks(filtered);
  }, [query, authorFilters, categoryFilters, booksLoading]);

  // Debounced search-as-you-type
  useEffect(() => {
    if (!initializedRef.current) return;
    // Skip re-executing the search when results were just restored from pageData
    if (restoredFromPageDataRef.current) {
      restoredFromPageDataRef.current = false;
      return;
    }
    if (query.length === 0) {
      ++searchIdRef.current;
      setResults([]);
      setHasSearched(false);
      setHasMore(true);
      setLoading(false);
      queryEmbeddingRef.current = null;
      return;
    }
    // Skip very short queries for semantic search — single characters like "G"
    // produce meaningless vector embeddings and waste 4-6s per search
    if (searchMode === 'semantic' && query.length < 3) {
      return;
    }

    setLoading(true);
    queryEmbeddingRef.current = null;
    const id = ++searchIdRef.current;
    const timer = setTimeout(() => {
      void fileSearch(socket, {
        query,
        mode: searchMode,
        ...buildBahaiSearchParams(authorFilters, categoryFilters),
        fileIds: bookFilterIds.length > 0 ? bookFilterIds : undefined,
        offset: 0,
      })
        .then((result) => {
          if (searchIdRef.current !== id) return;
          setResults(result.results);
          setHasMore(result.hasMore);
          setHasSearched(true);
          if (isDefined(result.queryEmbedding)) {
            queryEmbeddingRef.current = result.queryEmbedding;
          }
          pageData.set(PD_QUERY, query);
          pageData.set(PD_RESULTS, JSON.stringify(result.results));
          pageData.set(PD_AUTHOR, JSON.stringify(authorFilters));
          pageData.set(PD_CATEGORY, JSON.stringify(categoryFilters));
          pageData.set(PD_MODE, searchMode);
          if (bookFilterIds.length > 0) {
            pageData.set(PD_BOOK_IDS, JSON.stringify(bookFilterIds));
          } else {
            pageData.set(PD_BOOK_IDS, '');
          }
        })
        .catch((error: unknown) => {
          if (searchIdRef.current !== id) return;
          alertShowError({ global, error });
        })
        .finally(() => {
          if (searchIdRef.current !== id) return;
          setLoading(false);
        });
    }, 500);

    return () => {
      clearTimeout(timer);
    };
  }, [query, authorFilters, categoryFilters, searchMode, bookFilterIds]);

  // Load more results for infinite scroll
  const loadMore = useCallback(() => {
    if (
      loadingMoreRef.current ||
      !hasMoreRef.current ||
      (searchMode === 'semantic' && !isDefined(queryEmbeddingRef.current))
    ) {
      return;
    }
    loadingMoreRef.current = true;
    setIsLoadingMore(true);
    const id = searchIdRef.current;

    void fileSearch(socket, {
      query,
      mode: searchMode,
      ...buildBahaiSearchParams(authorFilters, categoryFilters),
      fileIds: bookFilterIds.length > 0 ? bookFilterIds : undefined,
      offset: resultsLengthRef.current,
      queryEmbedding:
        searchMode === 'semantic'
          ? queryEmbeddingRef.current ?? undefined
          : undefined,
    })
      .then((result) => {
        if (searchIdRef.current !== id) return;
        setResults((prev) => [...prev, ...result.results]);
        setHasMore(result.hasMore);
      })
      .catch((error: unknown) => {
        if (searchIdRef.current !== id) return;
        alertShowError({ global, error });
      })
      .finally(() => {
        setIsLoadingMore(false);
        loadingMoreRef.current = false;
      });
  }, [
    socket,
    query,
    searchMode,
    authorFilters,
    categoryFilters,
    bookFilterIds,
  ]);

  // Subscribe to scroll events for infinite scroll
  useEffect(() => {
    const unsubscribe = scrollView.subscribeScrollPositionChanged(
      (_reason, position) => {
        const { offset, viewSize, totalSize } = position;
        const distanceFromBottom = totalSize - offset - viewSize;

        if (
          distanceFromBottom < 200 &&
          hasMoreRef.current &&
          !loadingMoreRef.current
        ) {
          loadMore();
        }
      },
    );

    return unsubscribe;
  }, [loadMore]);

  const hasActiveFilters =
    authorFilters.length > 0 ||
    categoryFilters.length > 0 ||
    bookFilterIds.length > 0;

  return (
    <View style={{ ...style.panelView, gap: 12 }}>
      {/* Prominent search bar */}
      <SearchInput
        isPrimary
        value={query}
        onValueChanged={setQuery}
        placeholderKey="bahaiResearchPlaceholder"
        multiline
      />

      {/* Search mode chips + filter toggle */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        {searchModeValues.map((mode) => (
          <PressableOpacity
            key={mode}
            onPress={() => {
              setSearchMode(mode);
            }}
            style={{
              paddingTop: 6,
              paddingBottom: 6,
              paddingLeft: 14,
              paddingRight: 14,
              borderRadius: 20,
              background:
                searchMode === mode
                  ? 'var(--app-primary)'
                  : 'var(--app-secondary)',
            }}
          >
            <TextNormal
              text={searchModeToString(mode, strings)}
              size="smallBold"
              color={
                searchMode === mode
                  ? 'var(--app-primary-foreground)'
                  : undefined
              }
              disableLocalization
            />
          </PressableOpacity>
        ))}

        <View style={{ flex: 1 }} />

        <PressableOpacity
          onPress={() => {
            const newValue = !showFilters;
            setShowFilters(newValue);
            pageData.set(PD_SHOW_FILTERS, String(newValue));
          }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            paddingTop: 6,
            paddingBottom: 6,
            paddingLeft: 10,
            paddingRight: 10,
            borderRadius: 20,
            background: hasActiveFilters
              ? 'var(--app-primary)'
              : 'var(--app-secondary)',
          }}
        >
          <IconNormal
            icon={avSettingsIcon}
            style={{ width: 14, height: 14 }}
            color={
              hasActiveFilters ? 'var(--app-primary-foreground)' : undefined
            }
          />
          <TextNormal
            stringKey="bahaiFilters"
            size="smallBold"
            color={
              hasActiveFilters ? 'var(--app-primary-foreground)' : undefined
            }
          />
        </PressableOpacity>
      </View>

      {/* Search mode hint */}
      {query.length > 0 && (
        <TextNormal
          stringKey={
            searchMode === 'semantic'
              ? 'bahaiSearchModeSemanticHint'
              : 'bahaiSearchModeTextHint'
          }
          size="smallNormal"
          style={{ opacity: 0.5, paddingLeft: 4 }}
        />
      )}

      {/* Collapsible filters */}
      {showFilters && (
        <SettingGroup
          stringKey="bahaiFilters"
          items={[
            <SettingButton
              stringKey="bahaiSelectAuthors"
              value={
                authorFilters.length === 0
                  ? strings.bahaiAllAuthors
                  : sprintf(
                      strings.bahaiSelectedAuthorsCount,
                      authorFilters.length,
                    )
              }
              valueDisableLocalization
              onPress={() => {
                showContentPopup({
                  global,
                  content: (
                    <TagSelectPopupContent<BahaiAuthor>
                      initialSelected={authorFiltersRef.current}
                      allValues={bahaiAuthorValues}
                      labels={bahaiAuthorLabels}
                      headerKey="bahaiSelectAuthors"
                      countKey="bahaiSelectedAuthorsCount"
                      onSelectionChanged={(authors) => {
                        setAuthorFilters(authors);
                        authorFiltersRef.current = authors;
                      }}
                    />
                  ),
                  fullWidth: true,
                });
              }}
            />,
            <SettingButton
              stringKey="bahaiSelectCategories"
              value={
                categoryFilters.length === 0
                  ? strings.bahaiAllCategories
                  : sprintf(
                      strings.bahaiSelectedCategoriesCount,
                      categoryFilters.length,
                    )
              }
              valueDisableLocalization
              onPress={() => {
                showContentPopup({
                  global,
                  content: (
                    <TagSelectPopupContent<BahaiTextCategory>
                      initialSelected={categoryFiltersRef.current}
                      allValues={bahaiCategoryValues}
                      labels={bahaiTextCategoryLabels}
                      headerKey="bahaiSelectCategories"
                      countKey="bahaiSelectedCategoriesCount"
                      onSelectionChanged={(categories) => {
                        setCategoryFilters(categories);
                        categoryFiltersRef.current = categories;
                      }}
                    />
                  ),
                  fullWidth: true,
                });
              }}
            />,
            <SettingButton
              stringKey="bahaiSelectBooks"
              value={
                bookFilterIds.length === 0
                  ? strings.bahaiAllBooks
                  : sprintf(
                      strings.bahaiSelectedBooksCount,
                      bookFilterIds.length,
                    )
              }
              valueDisableLocalization
              onPress={() => {
                const allBooks = allBooksRef.current ?? [];
                showContentPopup({
                  global,
                  content: (
                    <BookSelectPopupContent
                      allBooks={allBooks}
                      initialSelectedIds={bookFilterIdsRef.current}
                      onSelectionChanged={(ids) => {
                        setBookFilterIds(ids);
                        bookFilterIdsRef.current = ids;
                        if (ids.length > 0) {
                          pageData.set(PD_BOOK_IDS, JSON.stringify(ids));
                        } else {
                          pageData.set(PD_BOOK_IDS, '');
                        }
                      }}
                    />
                  ),
                  fullWidth: true,
                });
              }}
            />,
          ]}
        />
      )}

      {query.length > 0 && loading && <Loading color="var(--app-primary)" />}

      {/* Book browsing when no search query */}
      {query.length === 0 && booksLoading && (
        <Loading color="var(--app-primary)" />
      )}

      {query.length === 0 && !booksLoading && books.length > 0 && (
        <View style={{ gap: 8 }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'flex-end',
              gap: 4,
            }}
          >
            <ButtonNormal
              icon={listBulletIcon}
              type={bookViewMode === 'list' ? 'primary' : 'default'}
              onPress={() => {
                setBookViewMode('list');
                pageData.set(PD_VIEW_MODE, 'list');
              }}
            />
            <ButtonNormal
              icon={squareGridIcon}
              type={bookViewMode === 'grid' ? 'primary' : 'default'}
              onPress={() => {
                setBookViewMode('grid');
                pageData.set(PD_VIEW_MODE, 'grid');
              }}
            />
          </View>

          {bookViewMode === 'list' &&
            books.map((book) => (
              <FileCell
                key={book._id}
                file={book}
                onFilePress={onBookPress}
                onFileContextMenu={onBookContextMenu}
              />
            ))}

          {bookViewMode === 'grid' && (
            <View>
              <LayoutTrackWidth onWidthChanged={onGridLayout} />
              {gridItemSize.width > 0 &&
                gridRows.map((row, rowIndex) => (
                  <View
                    key={rowIndex}
                    style={{
                      marginTop: rowIndex > 0 ? GRID_SPACING : 0,
                      height: gridItemSize.height + 40,
                      flexDirection: 'row',
                    }}
                  >
                    {row.map((book, col) => (
                      <View
                        key={book?._id ?? col}
                        style={{
                          width: gridItemSize.width,
                          height: gridItemSize.height + 40,
                          marginLeft: col === 0 ? 0 : GRID_SPACING,
                        }}
                      >
                        {isDefined(book) && (
                          <FileItem
                            file={book}
                            itemSize={gridItemSize}
                            showTitle
                            onFilePress={onBookPress}
                            onFileContextMenu={onBookContextMenu}
                          />
                        )}
                      </View>
                    ))}
                  </View>
                ))}
            </View>
          )}
        </View>
      )}

      {/* Search results */}
      {!loading && hasSearched && results.length === 0 && (
        <View
          style={{
            paddingTop: 24,
            paddingRight: 24,
            paddingBottom: 24,
            paddingLeft: 24,
            alignItems: 'center',
            opacity: 0.5,
          }}
        >
          <TextNormal stringKey="noResultsFound" size="mediumNormal" />
        </View>
      )}

      {!loading &&
        results.map((result, index) => (
          <PressableOpacity
            key={index}
            href={getInternalUriForPage('file', {
              path: result.fileId,
              charStart: String(result.charStart),
              charEnd: String(result.charEnd),
            })}
          >
            <View
              style={{
                position: 'relative',
                borderRadius: 16,
                background: 'var(--app-main)',
                paddingTop: 12,
                paddingRight: 12,
                paddingBottom: 12,
                paddingLeft: 12,
                gap: 6,
              }}
            >
              <TextNormal
                text={mdastToPlainText(result.text).replace(/\s*\n\s*/g, ' ')}
                size="mediumNormal"
                numberOfLines={3}
                disableLocalization
              />
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <TextNormal
                  text={`${getBookId(result)} — ${getAuthorLabel(result)}`}
                  size="smallNormal"
                  style={{ opacity: 0.6 }}
                  disableLocalization
                />
                {searchMode === 'semantic' && (
                  <TextNormal
                    text={`${Math.round(result.score * 100)}%`}
                    size="smallBold"
                    style={{ opacity: 0.4 }}
                    disableLocalization
                  />
                )}
              </View>
              <div
                style={{ position: 'absolute', top: 8, right: 8 }}
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                }}
              >
                <PressableOpacity
                  onPress={() => {
                    window.open(
                      getInternalUriForPage('file', {
                        path: result.fileId,
                        charStart: String(result.charStart),
                        charEnd: String(result.charEnd),
                      }),
                      '_blank',
                    );
                  }}
                  style={{
                    paddingTop: 4,
                    paddingRight: 4,
                    paddingBottom: 4,
                    paddingLeft: 4,
                    borderRadius: 8,
                    opacity: 0.4,
                  }}
                >
                  <IconNormal
                    icon={openExternalIcon}
                    style={{ width: 14, height: 14 }}
                  />
                </PressableOpacity>
              </div>
            </View>
          </PressableOpacity>
        ))}

      {isLoadingMore && (
        <View
          style={{
            paddingTop: 16,
            paddingRight: 16,
            paddingBottom: 16,
            paddingLeft: 16,
            alignItems: 'center',
          }}
        >
          <Loading color="var(--app-primary)" />
        </View>
      )}

      {!loading && hasSearched && results.length > 0 && !hasMore && (
        <View
          style={{
            paddingTop: 16,
            paddingRight: 16,
            paddingBottom: 16,
            paddingLeft: 16,
            alignItems: 'center',
            opacity: 0.5,
          }}
        >
          <TextNormal stringKey="noMoreResults" size="smallNormal" />
        </View>
      )}
    </View>
  );
}

export default function BahaiResearchPage() {
  return (
    <MainPage>
      <ScrollView>
        <Header stringKey="bahai" />
        <BahaiResearchContent />
      </ScrollView>
    </MainPage>
  );
}
