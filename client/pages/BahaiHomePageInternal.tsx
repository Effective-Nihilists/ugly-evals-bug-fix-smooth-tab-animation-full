import { PageLayout, View } from 'ugly-app/client';
import { BahaiHomeTab } from './BahaiHomeTab';

export default function BahaiHomePage() {
  return (
    <PageLayout>
      <View style={{ flex: 1, overflow: 'clip' }}>
        <BahaiHomeTab />
      </View>
    </PageLayout>
  );
}
