// @ts-nocheck
 
// TODO: Fix monolith imports — lifted from monolith, needs adaptation to ugly-app
import { SimpleScrollView } from 'ugly-app/client';
import { Header } from '../components/Header';
import { BahaiResearchContent } from './BahaiResearchPageInternal';

export function BahaiResearchTab({
  bookId,
  query,
}: {
  bookId?: string | null;
  query?: string | null;
}) {
  return (
    <SimpleScrollView>
      <Header stringKey="bahaiResearch" />
      <BahaiResearchContent bookId={bookId} initialQuery={query} />
    </SimpleScrollView>
  );
}
