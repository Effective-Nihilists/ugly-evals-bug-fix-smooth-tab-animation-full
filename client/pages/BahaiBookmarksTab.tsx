// @ts-nocheck
/* eslint-disable */
// TODO: Fix monolith imports — lifted from monolith, needs adaptation to ugly-app
import { MainPage } from 'client/common/components/MainPage';
import {
  bahaiTextBookmarkDelete,
  bahaiTextBookmarkList,
} from './BahaiTextBookmark';
import { useCallback, useEffect, useState } from 'react';
import { trashIcon } from 'shared/AppIcons';
import { BahaiTextBookmark } from 'shared/bahai/BahaiText';
import { style } from 'shared/DefaultStyle';
import { getFileTarget } from 'shared/File';
import { isDefined } from 'shared/Helper';

import { Header } from '../components/Header';
import { IconNormal } from '../components/IconNormal';

import { Loading, SimpleScrollView } from 'ugly-app/client';
import { alertShowError } from '../components/AlertInternal';
import { PressableOpacity } from '../components/PressableOpacity';
import { TextNormal } from '../components/TextNormal';
import { View } from '../components/View';
import { useGlobal, useSocketLoggedIn } from '../provider/GlobalContext';

export function BahaiBookmarksTab() {
  const global = useGlobal();
  const socket = useSocketLoggedIn();
  const [bookmarks, setBookmarks] = useState<BahaiTextBookmark[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void bahaiTextBookmarkList(socket)
      .then((result) => {
        setBookmarks(result);
      })
      .catch((error: unknown) => {
        alertShowError({ global, error });
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const handleDelete = useCallback(
    (bookmarkId: string) => {
      setBookmarks((prev) => prev.filter((b) => b._id !== bookmarkId));
      void bahaiTextBookmarkDelete(socket, { bookmarkId }).catch(
        (error: unknown) => {
          alertShowError({ global, error });
          // Reload on error
          void bahaiTextBookmarkList(socket).then(setBookmarks);
        },
      );
    },
    [socket, global.show],
  );

  const handlePress = useCallback(
    (bookmark: BahaiTextBookmark) => {
      const target = getFileTarget({ fileId: bookmark.fileId });
      global.push(target.page, {
        ...target.query,
        charStart: String(bookmark.charStart),
        charEnd: String(bookmark.charEnd),
      });
    },
    [global.push],
  );

  // Group bookmarks by book
  const grouped = bookmarks.reduce<
    Record<
      string,
      { title: string; author: string; items: BahaiTextBookmark[] }
    >
  >((acc, bookmark) => {
    const key = bookmark.fileId;
    if (!isDefined(acc[key])) {
      acc[key] = {
        title: bookmark.fileTitle,
        author: bookmark.author,
        items: [],
      };
    }
    acc[key].items.push(bookmark);
    return acc;
  }, {});

  return (
    <MainPage>
      <SimpleScrollView>
        <Header stringKey="bahaiBookmarks" />
        <View style={{ ...style.panelView, gap: 16 }}>
          {loading && <Loading color="var(--app-primary)" />}

          {!loading && bookmarks.length === 0 && (
            <View
              style={{
                paddingTop: 48,
                paddingBottom: 48,
                alignItems: 'center',
                opacity: 0.5,
              }}
            >
              <TextNormal stringKey="bahaiBookmarkEmpty" size="mediumNormal" />
            </View>
          )}

          {!loading &&
            Object.entries(grouped).map(([fileId, group]) => (
              <View key={fileId} style={{ gap: 8 }}>
                <TextNormal
                  text={group.title}
                  size="largeBold"
                  disableLocalization
                />
                {isDefined(group.author) && group.author.length > 0 && (
                  <TextNormal
                    text={group.author}
                    size="smallNormal"
                    style={{ opacity: 0.6 }}
                    disableLocalization
                  />
                )}
                {group.items.map((bookmark) => (
                  <PressableOpacity
                    key={bookmark._id}
                    onPress={() => {
                      handlePress(bookmark);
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
                        text={bookmark.text}
                        size="mediumNormal"
                        numberOfLines={4}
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
                          text={bookmark.created.toLocaleDateString()}
                          size="smallNormal"
                          style={{ opacity: 0.4 }}
                          disableLocalization
                        />
                        <PressableOpacity
                          onPress={() => {
                            handleDelete(bookmark._id);
                          }}
                          style={{
                            paddingTop: 4,
                            paddingBottom: 4,
                            paddingLeft: 8,
                            paddingRight: 8,
                          }}
                        >
                          <IconNormal
                            icon={trashIcon}
                            style={{ width: 16, height: 16 }}
                            color="var(--app-error)"
                          />
                        </PressableOpacity>
                      </View>
                    </View>
                  </PressableOpacity>
                ))}
              </View>
            ))}
        </View>
      </SimpleScrollView>
    </MainPage>
  );
}
