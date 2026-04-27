// @ts-nocheck
/* eslint-disable */
// TODO: Fix monolith imports — lifted from monolith, needs adaptation to ugly-app
import { AppTabPicker } from 'client/common/components/AppTabPicker';
import { useIsOnScreenKeyboardOpen } from 'client/common/components/KeyboardSpacer';
import { MainPage } from 'client/common/components/MainPage';
import { AuthPageModule } from 'client/common/components/PageFactory';

import { View } from 'client/common/components/View';
import { getBrowserPref } from 'client/common/provider/BrowserPrefs';
import { useGlobal, useRouter } from 'client/common/provider/GlobalContext';
import { useEffect } from 'react';
import { appNavItems, getAppNavPageMap, getAppNavTabs } from 'shared/AppNav';
import { SocketLoggedIn } from 'shared/AppSocket';
import { getEnumFromString } from 'shared/Helper';
import { getQueryOptional, QueryT } from 'shared/Notification';
import { PageT } from 'shared/Pages';
import { UserPrivate } from 'shared/UserPrivate';
import { UserPublic } from 'shared/UserPublic';
import { useSelectedTab } from 'ugly-app/client';
import { SmoothTabContentAllActive } from '../components/SmoothTabContent';
import { buildTabDictionary } from '../components/AppTabPickerHelpers';
import { BahaiAssistantTab } from './BahaiAssistantTab';
import { BahaiBookmarksTab } from './BahaiBookmarksTab';
import { BahaiHomeTab } from './BahaiHomeTab';
import { BahaiPrayersTab } from './BahaiPrayersTab';
import { BahaiResearchTab } from './BahaiResearchTab';
const bahaiNav = appNavItems.bahai!;

export type BahaiIndexPageTab =
  | 'home'
  | 'prayers'
  | 'research'
  | 'assistant'
  | 'bookmarks';

export const bahaiIndexPageTabs = getAppNavTabs('bahai') as BahaiIndexPageTab[];

export const bahaiIndexPageTabSet = new Set<BahaiIndexPageTab>(
  bahaiIndexPageTabs,
);

export interface BahaiIndexPageProps {
  tab: BahaiIndexPageTab | null;
  bookId: string | null;
  query: string | null;
}

export function getPageProps(
  _user: UserPublic,
  _userPrivate: UserPrivate,
  query: QueryT,
  _socket: SocketLoggedIn,
): BahaiIndexPageProps {
  const tab = getEnumFromString(
    getQueryOptional(query, 'tab'),
    bahaiIndexPageTabSet,
    null,
  );
  const bookId = getQueryOptional(query, 'bookId') ?? null;
  const searchQuery = getQueryOptional(query, 'query') ?? null;
  return { tab, bookId, query: searchQuery };
}

function Page(props: BahaiIndexPageProps) {
  const global = useGlobal();
  const router = useRouter();
  const isDesktopRedirect = global.isDesktop;
  const keyboardVisible = useIsOnScreenKeyboardOpen();

  const [selectedTab, setSelectedTab] = useSelectedTab(
    'research',
    bahaiIndexPageTabs,
    'tabAppPage',
    props.tab,
  );

  useEffect(() => {
    if (!isDesktopRedirect) return;
    const lastTab = props.tab ?? getBrowserPref('tabAppPage', 'research');
    const pageMap = getAppNavPageMap('bahai');
    router.replace((pageMap[lastTab] ?? 'bahaiResearch') as PageT, {});
  }, [isDesktopRedirect]);

  if (isDesktopRedirect) {
    return null;
  }

  const tabDictionary = buildTabDictionary<BahaiIndexPageTab>(bahaiNav, {
    home: {
      content: <BahaiHomeTab />,
    },
    prayers: {
      content: <BahaiPrayersTab />,
    },
    research: {
      content: <BahaiResearchTab bookId={props.bookId} query={props.query} />,
    },
    assistant: {
      content: <BahaiAssistantTab />,
    },
    bookmarks: {
      content: <BahaiBookmarksTab />,
    },
  });

  return (
    <MainPage
      hideToolbar
      hideSystemButtons
      bottom={
        <>
          {!keyboardVisible && (
            <View style={{ gap: 8, paddingTop: 8 }}>
              <AppTabPicker
                app={'bahai'}
                tabDictionary={tabDictionary}
                tabs={bahaiIndexPageTabs}
                selectedTab={selectedTab}
                setSelectedTab={setSelectedTab}
              />
            </View>
          )}
        </>
      }
    >
      <View style={{ flex: 1, overflow: 'clip' }}>
        <SmoothTabContentAllActive
          tabs={[...bahaiIndexPageTabs]}
          tabDictionary={tabDictionary}
          selectedTab={selectedTab}
        />
      </View>
    </MainPage>
  );
}

export default {
  getPageProps,
  Page,
} satisfies AuthPageModule<BahaiIndexPageProps>;
