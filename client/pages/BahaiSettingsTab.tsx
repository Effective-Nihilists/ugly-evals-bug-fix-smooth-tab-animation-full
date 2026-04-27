// @ts-nocheck
/* eslint-disable */
// TODO: Fix monolith imports — lifted from monolith, needs adaptation to ugly-app
import { Header } from 'client/common/components/Header';
import { SettingButton } from 'client/common/components/SettingButton';
import { SettingGroup } from 'client/common/components/SettingGroup';
import { showConfirmationPopup } from 'client/common/components/SimplePopup';
import { View } from 'client/common/components/View';
import { setBrowserPref } from 'client/common/provider/BrowserPrefs';
import {
  useGlobal,
  useSocketLoggedIn,
  useStrings,
} from 'client/common/provider/GlobalContext';
import { bahaiReset } from './BahaiFast';
import { style } from 'shared/DefaultStyle';
import { SimpleScrollView } from 'ugly-app/client';

export function BahaiSettingsTab() {
  const global = useGlobal();
  const socket = useSocketLoggedIn();
  const strings = useStrings();

  return (
    <SimpleScrollView>
      <Header stringKey="settings" />
      <View
        style={{
          ...style.panelView,
          marginLeft: 'auto',
          marginRight: 'auto',
          paddingTop: 8,
          paddingBottom: 8,
          gap: 16,
        }}
      >
        <SettingGroup
          items={[
            <SettingButton
              key="reset"
              stringKey="resetAppData"
              onPress={() => {
                showConfirmationPopup({
                  global,
                  strings,
                  onYes: () => {
                    global.runAsync('bahaiReset', async () => {
                      await bahaiReset(socket);
                      setBrowserPref('tabAppPage', 'home');
                      global.push('bahai', {});
                    });
                  },
                });
              }}
            />,
          ]}
        />
      </View>
    </SimpleScrollView>
  );
}
