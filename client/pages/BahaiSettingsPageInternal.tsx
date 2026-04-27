import { PageLayout, View } from 'ugly-app/client';
import { BahaiSettingsTab } from './BahaiSettingsTab';

export default function BahaiSettingsPage() {
  return (
    <PageLayout>
      <View style={{ flex: 1, overflow: 'clip' }}>
        <BahaiSettingsTab />
      </View>
    </PageLayout>
  );
}
