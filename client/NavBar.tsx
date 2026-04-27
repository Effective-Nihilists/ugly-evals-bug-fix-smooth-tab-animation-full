import { useState } from 'react';
import React from 'react';
import { Home, BookOpen, Search, MessageCircle, Bookmark, Settings } from 'lucide-react';
import { useRouter } from './router';

const tabs = [
  { route: 'home', label: 'Home', Icon: Home },
  { route: 'prayers', label: 'Prayers', Icon: BookOpen },
  { route: 'research', label: 'Research', Icon: Search },
  { route: 'assistant', label: 'Assistant', Icon: MessageCircle },
  { route: 'bookmarks', label: 'Bookmarks', Icon: Bookmark },
  { route: 'settings', label: 'Settings', Icon: Settings },
];

function NavBarInner() {
  const router = useRouter();
  const [current, setCurrent] = useState(window.location.pathname.replace(/^\//, '') || 'home');

  return (
    <nav data-id="app-nav" style={{
      display: 'flex',
      borderTop: '1px solid #ddd6cb',
      background: 'rgba(250, 248, 244, 0.97)',
      backdropFilter: 'blur(12px) saturate(150%)',
      padding: '5px 0 env(safe-area-inset-bottom, 0)',
      position: 'sticky',
      bottom: 0,
      zIndex: 100,
    }}>
      {tabs.map((tab) => {
        const active = current === tab.route || (current === '' && tab.route === 'home');
        const color = active ? '#6b2c3e' : '#9c9488';
        return (
          <button
            key={tab.route}
            data-id={`nav-${tab.route}`}
            onClick={() => {
              router.push(tab.route as never, {} as never);
              setCurrent(tab.route);
            }}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 3,
              padding: '5px 0 2px',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              fontSize: 9.5,
              fontWeight: active ? 600 : 400,
              color,
              letterSpacing: '0.04em',
              textTransform: 'uppercase' as const,
              fontFamily: "'Source Sans 3', sans-serif",
              transition: 'color 0.2s ease',
            }}
          >
            <tab.Icon size={19} strokeWidth={1.5} color={color} />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

class NavBarBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  override render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export function NavBar() {
  return (
    <NavBarBoundary>
      <NavBarInner />
    </NavBarBoundary>
  );
}
