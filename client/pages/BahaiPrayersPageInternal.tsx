import { PageLayout, View } from 'ugly-app/client';
import { BahaiPrayersTab } from './BahaiPrayersTab';

export default function BahaiPrayersPage() {
  return (
    <PageLayout>
      <View style={{ flex: 1, overflow: 'clip' }}>
        <BahaiPrayersTab />
      </View>
    </PageLayout>
  );
}
