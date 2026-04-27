// @ts-nocheck
/* eslint-disable */
// TODO: Fix monolith imports — lifted from monolith, needs adaptation to ugly-app
import { filePinSet, fileSearch } from 'client/frontend/File';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { avSettingsIcon, starFillIcon, starIcon } from 'shared/AppIcons';
import {
  BAHAI_PRAYER_TAG,
  bahaiPrayerCategories,
  bahaiPrayerCategoryMap,
} from 'shared/bahai/BahaiPrayer';
import { BahaiAuthor, bahaiAuthorLabels } from 'shared/bahai/BahaiText';
import { style } from 'shared/DefaultStyle';
import { FileBase, FileSearchResult, getFileTarget } from 'shared/File';
import { isDefined } from 'shared/Helper';
import { sprintf } from 'sprintf-js';

import { showContentPopup } from '../components/AppContentPopup';

import { Header } from '../components/Header';
import { IconNormal } from '../components/IconNormal';

import { Loading, SimpleScrollView } from 'ugly-app/client';
import { alertShowError } from '../components/AlertInternal';
import { PressableOpacity } from '../components/PressableOpacity';
import { SearchInput } from '../components/SearchInput';
import { SettingButton } from '../components/SettingButton';
import { SettingGroup } from '../components/SettingGroup';
import { TextNormal } from '../components/TextNormal';
import { View } from '../components/View';
import {
  useGlobal,
  useSocketLoggedIn,
  useStrings,
} from '../provider/GlobalContext';
import { TagSelectPopupContent } from './BahaiResearchPageInternal';

// Prayer category slugs for the filter popup
const prayerCategorySlugs = bahaiPrayerCategories.map((c) => c.slug);
const prayerCategoryLabels: Record<string, string> = Object.fromEntries(
  bahaiPrayerCategories.map((c) => [c.slug, c.name]),
);

// Author values relevant to prayers
const prayerAuthorValues: BahaiAuthor[] = ['bahaullah', 'bab', 'abdulbaha'];

export function BahaiPrayersTab() {
  const global = useGlobal();
  const socket = useSocketLoggedIn();
  const strings = useStrings();

  const [allPrayers, setAllPrayers] = useState<FileBase[]>([]);
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<FileSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const searchIdRef = useRef(0);

  // Filter state
  const [showFilters, setShowFilters] = useState(false);
  const [authorFilters, setAuthorFilters] = useState<BahaiAuthor[]>([]);
  const [categoryFilters, setCategoryFilters] = useState<string[]>([]);
  const authorFiltersRef = useRef<BahaiAuthor[]>([]);
  const categoryFiltersRef = useRef<string[]>([]);

  // Load all prayer files on mount
  useEffect(() => {
    void socket
      .getQuery<FileBase>(
        'file',
        [
          {
            $match: {
              tags: { $in: ['bahai'] },
              type: 'markdown',
            },
          },
          {
            $match: {
              tags: { $in: [BAHAI_PRAYER_TAG] },
            },
          },
          {
            $project: {
              _id: 1,
              title: 1,
              tags: 1,
              text: 1,
              bookMetadata: 1,
            },
          },
          { $sort: { title: 1 } },
        ],
        { limit: 600 },
      )
      .then((result) => {
        setAllPrayers(result);
        const pinned = new Set<string>();
        for (const f of result) {
          if ((f as FileBase & { pinned?: boolean }).pinned) {
            pinned.add(f._id);
          }
        }
        setPinnedIds(pinned);
      })
      .catch((error: unknown) => {
        alertShowError({ global, error });
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  // Debounced search
  useEffect(() => {
    if (query.trim().length === 0) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    setSearching(true);
    const id = ++searchIdRef.current;

    // Build tag filters for search
    const tags: string[] = [BAHAI_PRAYER_TAG];
    const tagGroups: string[][] = [];
    if (authorFilters.length > 0) {
      tagGroups.push(authorFilters);
    }
    if (categoryFilters.length > 0) {
      tagGroups.push(categoryFilters);
    }

    const timer = setTimeout(() => {
      void fileSearch(socket, {
        query,
        mode: 'semantic',
        tags,
        tagGroups: tagGroups.length > 0 ? tagGroups : undefined,
        topK: 20,
        offset: 0,
      })
        .then((result) => {
          if (id === searchIdRef.current) {
            setSearchResults(result.results);
          }
        })
        .catch((error: unknown) => {
          alertShowError({ global, error });
        })
        .finally(() => {
          if (id === searchIdRef.current) {
            setSearching(false);
          }
        });
    }, 300);

    return () => {
      clearTimeout(timer);
    };
  }, [query, authorFilters, categoryFilters]);

  const handleTogglePin = useCallback(
    (fileId: string) => {
      const wasPinned = pinnedIds.has(fileId);
      setPinnedIds((prev) => {
        const next = new Set(prev);
        if (wasPinned) {
          next.delete(fileId);
        } else {
          next.add(fileId);
        }
        return next;
      });
      void filePinSet(socket, { fileId, pinned: !wasPinned }).catch(
        (error: unknown) => {
          alertShowError({ global, error });
          setPinnedIds((prev) => {
            const next = new Set(prev);
            if (wasPinned) {
              next.add(fileId);
            } else {
              next.delete(fileId);
            }
            return next;
          });
        },
      );
    },
    [socket, pinnedIds],
  );

  const handlePressFile = useCallback(
    (fileId: string) => {
      const target = getFileTarget({ fileId });
      global.push(target.page, target.query);
    },
    [global.push],
  );

  // Filter prayers by author and category
  const filteredPrayers = useMemo(() => {
    let result = allPrayers;
    if (authorFilters.length > 0) {
      result = result.filter(
        (p) =>
          isDefined(p.tags) && authorFilters.some((a) => p.tags!.includes(a)),
      );
    }
    if (categoryFilters.length > 0) {
      result = result.filter(
        (p) =>
          isDefined(p.tags) && categoryFilters.some((c) => p.tags!.includes(c)),
      );
    }
    return result;
  }, [allPrayers, authorFilters, categoryFilters]);

  // Separate favorites from others
  const favoritePrayers = useMemo(
    () => filteredPrayers.filter((p) => pinnedIds.has(p._id)),
    [filteredPrayers, pinnedIds],
  );
  const otherPrayers = useMemo(
    () => filteredPrayers.filter((p) => !pinnedIds.has(p._id)),
    [filteredPrayers, pinnedIds],
  );

  const isSearching = query.trim().length > 0;
  const hasActiveFilters =
    authorFilters.length > 0 || categoryFilters.length > 0;

  function getAuthorLabel(prayer: FileBase): string | null {
    const tags = prayer.tags ?? [];
    for (const tag of tags) {
      const label = bahaiAuthorLabels[tag as BahaiAuthor];
      if (isDefined(label)) {
        return label;
      }
    }
    return null;
  }

  function getCategoryLabel(prayer: FileBase): string | null {
    const tags = prayer.tags ?? [];
    for (const tag of tags) {
      const name = bahaiPrayerCategoryMap.get(tag);
      if (isDefined(name)) {
        return name;
      }
    }
    return null;
  }

  function renderPrayerCard(prayer: FileBase) {
    const author = getAuthorLabel(prayer);
    const category = getCategoryLabel(prayer);
    const isPinned = pinnedIds.has(prayer._id);
    const previewText =
      prayer.text
        ?.replace(/[#>*_\[\]]/g, '')
        .replace(/\n+/g, ' ')
        .trim() ?? '';

    return (
      <PressableOpacity
        key={prayer._id}
        onPress={() => {
          handlePressFile(prayer._id);
        }}
      >
        <View
          style={{
            borderRadius: 12,
            background: 'var(--app-main)',
            paddingTop: 12,
            paddingRight: 12,
            paddingBottom: 12,
            paddingLeft: 12,
            gap: 8,
          }}
        >
          <TextNormal
            text={previewText}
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
            <View
              style={{
                flexDirection: 'row',
                gap: 8,
                alignItems: 'center',
                flex: 1,
              }}
            >
              {isDefined(author) && (
                <TextNormal
                  text={author}
                  size="smallNormal"
                  style={{ opacity: 0.5 }}
                  disableLocalization
                />
              )}
              {isDefined(category) && (
                <View
                  style={{
                    paddingTop: 2,
                    paddingBottom: 2,
                    paddingLeft: 8,
                    paddingRight: 8,
                    borderRadius: 10,
                    background: 'var(--app-secondary)',
                  }}
                >
                  <TextNormal
                    text={category}
                    size="smallNormal"
                    style={{ opacity: 0.7 }}
                    disableLocalization
                  />
                </View>
              )}
            </View>
            <PressableOpacity
              onPress={() => {
                handleTogglePin(prayer._id);
              }}
              style={{
                paddingTop: 4,
                paddingBottom: 4,
                paddingLeft: 8,
                paddingRight: 8,
              }}
            >
              <IconNormal
                icon={isPinned ? starFillIcon : starIcon}
                style={{ width: 18, height: 18 }}
                color={
                  isPinned ? 'var(--app-primary)' : 'var(--app-foreground)'
                }
              />
            </PressableOpacity>
          </View>
        </View>
      </PressableOpacity>
    );
  }

  function renderSearchResult(result: FileSearchResult) {
    const prayer = allPrayers.find((p) => p._id === result.fileId);
    if (isDefined(prayer)) {
      return renderPrayerCard(prayer);
    }
    return (
      <PressableOpacity
        key={`${result.fileId}-${result.charStart}`}
        onPress={() => {
          handlePressFile(result.fileId);
        }}
      >
        <View
          style={{
            borderRadius: 12,
            background: 'var(--app-main)',
            paddingTop: 12,
            paddingRight: 12,
            paddingBottom: 12,
            paddingLeft: 12,
            gap: 8,
          }}
        >
          <TextNormal
            text={result.text}
            size="mediumNormal"
            numberOfLines={3}
            disableLocalization
          />
        </View>
      </PressableOpacity>
    );
  }

  return (
    <SimpleScrollView>
      <Header stringKey="bahaiPrayers" />
      <View style={{ ...style.panelView, gap: 12 }}>
        {/* Search bar */}
        <SearchInput
          isPrimary
          value={query}
          onValueChanged={setQuery}
          placeholderKey="bahaiPrayerSearchPlaceholder"
        />

        {/* Filter toggle */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <View style={{ flex: 1 }} />
          <PressableOpacity
            onPress={() => {
              setShowFilters(!showFilters);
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

        {/* Collapsible filters */}
        {showFilters && (
          <SettingGroup
            stringKey="bahaiFilters"
            items={[
              <SettingButton
                stringKey="bahaiPrayerSelectAuthors"
                value={
                  authorFilters.length === 0
                    ? strings.bahaiAllPrayerCategories
                    : sprintf(
                        strings.bahaiPrayerSelectedAuthorsCount,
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
                        allValues={prayerAuthorValues}
                        labels={bahaiAuthorLabels}
                        headerKey="bahaiPrayerSelectAuthors"
                        countKey="bahaiPrayerSelectedAuthorsCount"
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
                stringKey="bahaiPrayerSelectCategories"
                value={
                  categoryFilters.length === 0
                    ? strings.bahaiAllPrayerCategories
                    : sprintf(
                        strings.bahaiPrayerSelectedCategoriesCount,
                        categoryFilters.length,
                      )
                }
                valueDisableLocalization
                onPress={() => {
                  showContentPopup({
                    global,
                    content: (
                      <TagSelectPopupContent<string>
                        initialSelected={categoryFiltersRef.current}
                        allValues={prayerCategorySlugs}
                        labels={prayerCategoryLabels}
                        headerKey="bahaiPrayerSelectCategories"
                        countKey="bahaiPrayerSelectedCategoriesCount"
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
            ]}
          />
        )}

        {/* Loading */}
        {(loading || searching) && <Loading color="var(--app-primary)" />}

        {/* Search results */}
        {isSearching && !searching && (
          <View style={{ gap: 8 }}>
            {searchResults.length === 0 && (
              <View
                style={{
                  paddingTop: 48,
                  paddingBottom: 48,
                  alignItems: 'center',
                  opacity: 0.5,
                }}
              >
                <TextNormal
                  stringKey="bahaiPrayerNoResults"
                  size="mediumNormal"
                />
              </View>
            )}
            {searchResults.map((result) => renderSearchResult(result))}
          </View>
        )}

        {/* Browse mode (not searching) */}
        {!isSearching && !loading && (
          <>
            {/* Favorites section */}
            {favoritePrayers.length > 0 && (
              <View style={{ gap: 8 }}>
                <TextNormal stringKey="bahaiPrayerFavorites" size="largeBold" />
                {favoritePrayers.map((prayer) => renderPrayerCard(prayer))}
              </View>
            )}

            {/* All prayers */}
            <View style={{ gap: 8 }}>
              {favoritePrayers.length === 0 && otherPrayers.length === 0 && (
                <View
                  style={{
                    paddingTop: 48,
                    paddingBottom: 48,
                    alignItems: 'center',
                    opacity: 0.5,
                  }}
                >
                  <TextNormal
                    stringKey="bahaiPrayerNoResults"
                    size="mediumNormal"
                  />
                </View>
              )}
              {otherPrayers.map((prayer) => renderPrayerCard(prayer))}
            </View>
          </>
        )}
      </View>
    </SimpleScrollView>
  );
}
