import { PageLayout, View } from 'ugly-app/client';
import { BahaiBookmarksTab } from './BahaiBookmarksTab';

export default function BahaiBookmarksPage() {
  return (
    <PageLayout>
      <View style={{ flex: 1, overflow: 'clip' }}>
        <BahaiBookmarksTab />
      </View>
    </PageLayout>
  );
}
