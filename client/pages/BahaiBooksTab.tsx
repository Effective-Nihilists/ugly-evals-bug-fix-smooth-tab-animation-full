// @ts-nocheck
/* eslint-disable */
// TODO: Fix monolith imports — lifted from monolith, needs adaptation to ugly-app
import { filePinSet } from 'client/frontend/File';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  listBulletIcon,
  searchIcon,
  squareGridIcon,
  starFillIcon,
  starIcon,
} from 'shared/AppIcons';
import {
  BahaiAuthor,
  BahaiTextCategory,
  bahaiAuthorLabels,
  bahaiTextCategoryLabels,
} from 'shared/bahai/BahaiText';
import { style } from 'shared/DefaultStyle';
import { FileBase, UserPrivateFile, getFileTarget } from 'shared/File';
import { chunkArrayWithExpand, isDefined } from 'shared/Helper';
import { StringTable } from 'shared/lang/StringTable';

import { ButtonNormal } from '../components/ButtonNormal';
import { FileCell } from '../components/FileList';
import { FileItem } from '../components/FilesPage';
import { Header } from '../components/Header';
import { IconNormal } from '../components/IconNormal';

import { LayoutTrackWidth, Loading, SimpleScrollView } from 'ugly-app/client';
import { alertShowError } from '../components/AlertInternal';
import { MenuRect } from '../components/Menu';
import { PressableOpacity } from '../components/PressableOpacity';
import { SettingEnumInput } from '../components/SettingEnumInput';
import { SettingGroup } from '../components/SettingGroup';
import { SettingTextInput } from '../components/SettingTextInput';
import { TextNormal } from '../components/TextNormal';
import { View } from '../components/View';
import {
  useGlobal,
  useSocketLoggedIn,
  useUser,
} from '../provider/GlobalContext';

type AuthorFilter = BahaiAuthor | 'all';
type CategoryFilter = BahaiTextCategory | 'all';

const authorFilterValues: AuthorFilter[] = [
  'all',
  'bahaullah',
  'bab',
  'abdulbaha',
  'shoghieffendi',
  'uhj',
  'other',
];

const categoryFilterValues: CategoryFilter[] = [
  'all',
  'scripture',
  'interpretation',
  'prayer',
  'guidance',
  'history',
  'compilation',
];

function authorFilterToString(
  value: AuthorFilter,
  strings: StringTable,
): string {
  if (value === 'all') {
    return strings.bahaiAllAuthors;
  }
  return bahaiAuthorLabels[value];
}

function categoryFilterToString(
  value: CategoryFilter,
  strings: StringTable,
): string {
  if (value === 'all') {
    return strings.bahaiAllCategories;
  }
  return bahaiTextCategoryLabels[value];
}

type BookViewMode = 'list' | 'grid';

const GRID_COLUMNS = 3;
const GRID_SPACING = 8;

export function BahaiBooksTab() {
  const global = useGlobal();
  const user = useUser();
  const socket = useSocketLoggedIn();
  const allBooksRef = useRef<FileBase[] | null>(null);
  const [books, setBooks] = useState<FileBase[]>([]);
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [titleQuery, setTitleQuery] = useState('');
  const [authorFilter, setAuthorFilter] = useState<AuthorFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [bookViewMode, setBookViewMode] = useState<BookViewMode>('grid');
  const [gridItemSize, setGridItemSize] = useState({ width: 0, height: 0 });

  // Fetch all bahai books and pinned files on mount.
  // Uses localStorage cache with 1-hour TTL for books to avoid slow DB query on every mount.
  useEffect(() => {
    const CACHE_KEY = 'bahaiBooksTab';
    const CACHE_TTL = 60 * 60 * 1000; // 1 hour

    const loadData = async () => {
      try {
        // Try localStorage cache for books
        let cachedBooks: FileBase[] | null = null;
        try {
          const cached = localStorage.getItem(CACHE_KEY);
          if (isDefined(cached)) {
            const parsed = JSON.parse(cached) as {
              ts: number;
              data: FileBase[];
            };
            if (
              Date.now() - parsed.ts < CACHE_TTL &&
              Array.isArray(parsed.data)
            ) {
              cachedBooks = parsed.data;
            }
          }
        } catch {
          // Invalid cache, fall through to fetch
        }

        const [allBooks, pinnedFiles] = await Promise.all([
          isDefined(cachedBooks)
            ? Promise.resolve(cachedBooks)
            : socket.getQuery<FileBase>(
                'file',
                [
                  { $match: { tags: 'bahai', type: 'markdown' } },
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
              ),
          socket.getDocs<UserPrivateFile>(
            'userPrivateFile',
            { userPrivateId: user._id, pinned: true },
            { limit: 1000 },
          ),
        ]);

        // Cache books if freshly fetched
        if (!isDefined(cachedBooks)) {
          try {
            localStorage.setItem(
              CACHE_KEY,
              JSON.stringify({ ts: Date.now(), data: allBooks }),
            );
          } catch {
            // localStorage full or unavailable, ignore
          }
        }

        allBooksRef.current = allBooks;
        const bahaiPinnedIds = new Set(
          pinnedFiles
            .filter((f) => isDefined(f.tags) && f.tags.includes('bahai'))
            .map((f) => f._id),
        );
        setPinnedIds(bahaiPinnedIds);
        setBooks(allBooks);
      } catch (error: unknown) {
        alertShowError({ global, error });
      } finally {
        setLoading(false);
      }
    };
    void loadData();
  }, [socket, user._id]);

  // Apply filters when query/author/category change
  const filteredBooks = useMemo(() => {
    let filtered = allBooksRef.current ?? books;

    if (authorFilter !== 'all') {
      filtered = filtered.filter(
        (book) => isDefined(book.tags) && book.tags.includes(authorFilter),
      );
    }
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(
        (book) => isDefined(book.tags) && book.tags.includes(categoryFilter),
      );
    }
    if (titleQuery.length > 0) {
      const q = titleQuery.toLowerCase();
      filtered = filtered.filter((book) =>
        book.title.toLowerCase().includes(q),
      );
    }

    // Sort: pinned first, then alphabetical
    const pinned = filtered.filter((b) => pinnedIds.has(b._id));
    const unpinned = filtered.filter((b) => !pinnedIds.has(b._id));
    pinned.sort((a, b) => a.title.localeCompare(b.title));
    unpinned.sort((a, b) => a.title.localeCompare(b.title));
    return { pinned, unpinned };
  }, [books, titleQuery, authorFilter, categoryFilter, pinnedIds]);

  const allFiltered = useMemo(
    () => [...filteredBooks.pinned, ...filteredBooks.unpinned],
    [filteredBooks],
  );

  const gridRows = useMemo(
    () => chunkArrayWithExpand(allFiltered, GRID_COLUMNS),
    [allFiltered],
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

  const onTogglePin = useCallback(
    (fileId: string) => {
      const currentlyPinned = pinnedIds.has(fileId);
      const newPinned = !currentlyPinned;

      // Optimistic update
      setPinnedIds((prev) => {
        const next = new Set(prev);
        if (newPinned) {
          next.add(fileId);
        } else {
          next.delete(fileId);
        }
        return next;
      });

      filePinSet(socket, { fileId, pinned: newPinned }).catch(
        (error: unknown) => {
          // Revert on error
          setPinnedIds((prev) => {
            const next = new Set(prev);
            if (currentlyPinned) {
              next.add(fileId);
            } else {
              next.delete(fileId);
            }
            return next;
          });
          alertShowError({ global, error });
        },
      );
    },
    [socket, pinnedIds],
  );

  const onBookContextMenu = useCallback(
    (_location: MenuRect, _file: FileBase) => {
      // No context menu for now
    },
    [],
  );

  return (
    <SimpleScrollView>
      <Header stringKey="bahaiBooks" />
      <View style={{ ...style.panelView, gap: 12 }}>
        <SettingGroup
          items={[
            <SettingTextInput
              nameKey="bahaiSearchBooks"
              value={titleQuery}
              onValueChanged={setTitleQuery}
            />,
            <SettingEnumInput
              nameKey="bahaiAllAuthors"
              value={authorFilter}
              values={authorFilterValues}
              valueToString={authorFilterToString}
              onValueChanged={setAuthorFilter}
            />,
            <SettingEnumInput
              nameKey="bahaiAllCategories"
              value={categoryFilter}
              values={categoryFilterValues}
              valueToString={categoryFilterToString}
              onValueChanged={setCategoryFilter}
            />,
          ]}
        />

        {loading && <Loading color="var(--app-primary)" />}

        {!loading && allFiltered.length === 0 && (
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
            <TextNormal
              stringKey={
                titleQuery.length > 0 ||
                authorFilter !== 'all' ||
                categoryFilter !== 'all'
                  ? 'noResultsFound'
                  : 'bahaiNoFavorites'
              }
              size="mediumNormal"
            />
          </View>
        )}

        {!loading && allFiltered.length > 0 && (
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
                }}
              />
              <ButtonNormal
                icon={squareGridIcon}
                type={bookViewMode === 'grid' ? 'primary' : 'default'}
                onPress={() => {
                  setBookViewMode('grid');
                }}
              />
            </View>

            {bookViewMode === 'list' &&
              allFiltered.map((book) => (
                <View
                  key={book._id}
                  style={{ flexDirection: 'row', alignItems: 'center' }}
                >
                  <View style={{ flex: 1 }}>
                    <FileCell
                      file={book}
                      onFilePress={onBookPress}
                      onFileContextMenu={onBookContextMenu}
                    />
                  </View>
                  <PressableOpacity
                    onPress={() => {
                      global.push('bahai', {
                        tab: 'research',
                        bookId: book._id,
                      });
                    }}
                    style={{
                      width: 36,
                      height: 36,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <IconNormal
                      icon={searchIcon}
                      style={{ width: 20, height: 20 }}
                      color="var(--app-foreground-20)"
                    />
                  </PressableOpacity>
                  <PressableOpacity
                    onPress={() => {
                      onTogglePin(book._id);
                    }}
                    style={{
                      width: 36,
                      height: 36,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <IconNormal
                      icon={pinnedIds.has(book._id) ? starFillIcon : starIcon}
                      style={{ width: 20, height: 20 }}
                      color={
                        pinnedIds.has(book._id)
                          ? 'var(--app-primary)'
                          : 'var(--app-foreground-20)'
                      }
                    />
                  </PressableOpacity>
                </View>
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
                            <View style={{ flex: 1 }}>
                              <FileItem
                                file={book}
                                itemSize={gridItemSize}
                                showTitle
                                onFilePress={onBookPress}
                                onFileContextMenu={onBookContextMenu}
                              />
                              <PressableOpacity
                                onPress={() => {
                                  global.push('bahai', {
                                    tab: 'research',
                                    bookId: book._id,
                                  });
                                }}
                                style={{
                                  position: 'absolute',
                                  top: 4,
                                  right: 36,
                                  width: 28,
                                  height: 28,
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  borderRadius: 14,
                                  backgroundColor: 'var(--app-black-40)',
                                }}
                              >
                                <IconNormal
                                  icon={searchIcon}
                                  style={{ width: 16, height: 16 }}
                                  color="var(--app-white-60)"
                                />
                              </PressableOpacity>
                              <PressableOpacity
                                onPress={() => {
                                  onTogglePin(book._id);
                                }}
                                style={{
                                  position: 'absolute',
                                  top: 4,
                                  right: 4,
                                  width: 28,
                                  height: 28,
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  borderRadius: 14,
                                  backgroundColor: 'var(--app-black-40)',
                                }}
                              >
                                <IconNormal
                                  icon={
                                    pinnedIds.has(book._id)
                                      ? starFillIcon
                                      : starIcon
                                  }
                                  style={{ width: 16, height: 16 }}
                                  color={
                                    pinnedIds.has(book._id)
                                      ? 'var(--app-primary)'
                                      : 'var(--app-white-60)'
                                  }
                                />
                              </PressableOpacity>
                            </View>
                          )}
                        </View>
                      ))}
                    </View>
                  ))}
              </View>
            )}
          </View>
        )}
      </View>
    </SimpleScrollView>
  );
}
