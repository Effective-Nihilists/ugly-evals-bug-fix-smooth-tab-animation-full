import React from 'react';
import { FeedbackButton } from 'ugly-app/client';
import { RouterView } from './router';

export default function App(): React.ReactElement {
  return (
    <>
      <RouterView />
      <FeedbackButton />
    </>
  );
}
