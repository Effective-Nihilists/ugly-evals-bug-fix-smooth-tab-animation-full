import { bootstrapApp, FeedbackButton } from 'ugly-app/client';
import { en } from '../shared/lang/en';
import { messages, requests } from '../shared/api';
import { NavBar } from './NavBar';
import { RouterProvider, RouterView } from './router';
import './styles.css';

bootstrapApp({
  requests,
  messages,
  RouterProvider,
  strings: {
    defaultLang: 'en',
    langs: ['en'],
    defaultTable: en,
    loadTable: (lang: string) => {
      if (lang === 'en') return Promise.resolve(en);
      return Promise.resolve(en);
    },
  },
  render: () => (
    <RouterProvider>
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        {/* Feedback button repositioned to top-right */}
        <div className="feedback-override">
          <FeedbackButton />
        </div>
        <div style={{ flex: 1, overflow: 'auto' }}>
          <RouterView />
        </div>
        <NavBar />
      </div>
    </RouterProvider>
  ),
});
