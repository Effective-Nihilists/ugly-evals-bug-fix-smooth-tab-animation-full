import { PageLayout, View } from 'ugly-app/client';
import { BahaiAssistantTab } from './BahaiAssistantTab';

export default function BahaiAssistantPage() {
  return (
    <PageLayout>
      <View style={{ flex: 1, overflow: 'clip' }}>
        <BahaiAssistantTab />
      </View>
    </PageLayout>
  );
}
