/**
 * Monolith compatibility stubs.
 *
 * These are placeholder exports for components and utilities that existed in the
 * monolith app but have not yet been ported to bahai-app. Files with @ts-nocheck
 * import from these stubs so that Vite can resolve the modules at bundle time.
 *
 * Each stub either returns a no-op, a dummy component, or re-exports from ugly-app
 * where an equivalent exists. As individual components are properly ported, their
 * imports should be updated to point to real implementations and the stub removed.
 */

// Noop function for any callback-style API
 
const noop = (..._args: any[]): any => undefined;

// Noop that returns a rejected promise — used for socket stubs so .then() chains don't crash
 
const asyncNoop = (..._args: any[]): Promise<any> => Promise.resolve(null);

// Dummy React component
 
const DummyComponent = (_props: any) => null;

// --- shared/DefaultStyle ---
// Callers import `{ style }` from `shared/DefaultStyle`; the
// `DefaultStyle` re-export is kept for any consumer that imports the
// whole namespace or expects the legacy module-shape alias.
export { style, style as DefaultStyle } from './style';

// --- shared/AppIcons ---
// Lucide-compatible icon stubs — these are component references in the monolith
export const avSettingsIcon = DummyComponent;
export const bookIcon = DummyComponent;
export const bookmarkIcon = DummyComponent;
export const calendarIcon = DummyComponent;
export const gearFillIcon = DummyComponent;
export const globeIcon = DummyComponent;
export const listBulletIcon = DummyComponent;
export const notificationIcon = DummyComponent;
export const openExternalIcon = DummyComponent;
export const searchIcon = DummyComponent;
export const sparklesIcon = DummyComponent;
export const speakerWave3Icon = DummyComponent;
export const squareGridIcon = DummyComponent;
export const starIcon = DummyComponent;
export const starFillIcon = DummyComponent;
export const trashIcon = DummyComponent;
export type AppIcon = unknown;

// --- shared/Helper ---
export function isDefined<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}
export function chunkArrayWithExpand<T>(arr: T[], size: number): (T | null)[][] {
  const result: (T | null)[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    const chunk: (T | null)[] = arr.slice(i, i + size);
    while (chunk.length < size) chunk.push(null);
    result.push(chunk);
  }
  return result;
}
export function getEnumFromString<T extends string>(
  values: readonly T[],
  value: string | undefined,
): T | undefined {
  if (!value) return undefined;
  return values.includes(value as T) ? (value as T) : undefined;
}
export function isNonEmptyArray<T>(value: T[]): value is [T, ...T[]] {
  return value.length > 0;
}

// --- shared/File ---
export interface FileBase {
  _id: string;
  title: string;
  thumbnail?: string;
  type: string;
  tags?: string[];
  [key: string]: unknown;
}
export interface UserPrivateFile {
  fileId: string;
  pinned?: boolean;
  [key: string]: unknown;
}
export interface FileSearchResult {
  fileId: string;
  text: string;
  charStart: number;
  charEnd: number;
  score: number;
  tags: string[];
  [key: string]: unknown;
}
export type FileSearchMode = 'semantic' | 'text';
export function getFileTarget(opts: { fileId: string }): { page: string; query?: Record<string, string> } {
  return { page: 'file', query: { path: opts.fileId } };
}

// --- shared/lang/StringTable ---
 
export type StringTable = Record<string, any>;
export type StringKey = string;

// --- shared/URL ---
export function getPublicUriForPage(_page: string, _params?: Record<string, string>): string {
  return '#';
}
export function getInternalUriForPage(page: string, params?: Record<string, string>): string {
  const qs = params ? '?' + new URLSearchParams(params).toString() : '';
  return `/${page}${qs}`;
}

// --- shared/Notification ---
export function getQueryOptional(data: Record<string, string> | undefined, key: string): string | undefined {
  return data?.[key];
}
export type QueryT = Record<string, string>;

// --- shared/AppSocket ---
 
export type SocketLoggedIn = any;

// --- shared/UserPrivate ---
 
export type UserPrivate = any;
export function isDebugOrAdmin(_user: unknown): boolean {
  return false;
}

// --- shared/UserPublic ---
 
export type UserPublic = any;
export type UserLang = string;
export const userLangs: string[] = ['en'];
export const userLangFlags: Record<string, string> = { en: '🇺🇸' };
export const userLangLongNames: Record<string, string> = { en: 'English' };

// --- shared/AppDomain ---
export function getDomainAppName(): string {
  return 'Bahá\u2019í Texts';
}

// --- shared/AppNav ---
export const appNavItems: Record<string, unknown> = { bahai: {} };
export function getAppNavPageMap(): Record<string, string> { return {}; }
export function getAppNavTabs(): unknown[] { return []; }

// --- shared/Bot ---
export const bahaiTextBotId = 'bahai-text-bot';

// --- shared/Conversation ---
export function getConversationIdForUsers(userId1: string, userId2: string): string {
  return [userId1, userId2].sort().join('_');
}

// --- shared/Pages ---
export type PageT = string;

// --- shared/Functions ---
export type EmptyOutput = Record<string, never>;

// --- shared/markdown/MdastParser ---
export function mdastToPlainText(text: string): string {
  return text;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mdastToPlainTextAny(text: any): string {
  return String(text ?? '');
}

// --- client/common/components stubs ---
// Map monolith component names to real ugly-app components where possible.
import {
  Button as _Button,
  Card as _Card,
  Header as _Header,
  Input as _Input,
  Image as _Image,
  Pressable as _Pressable,
  SettingGroup as _SettingGroup,
  SelectView as _SelectView,
  ScrollView as _ScrollView,
  SimpleScrollView as _SimpleScrollView,
  Loading as _Loading,
  View as _View,
  alertShowError as _alertShowError,
  alertShowMessage as _alertShowMessage,
} from 'ugly-app/client';
import type { ReactNode, CSSProperties } from 'react';
import { createElement, useState as _useState, useEffect as _useEffect, useRef as _useRef, useCallback as _useCallback } from 'react';

export { _View as View };

// MainPage — page container with sacred styling
 
export function MainPage(props: { children?: ReactNode }) {
  return createElement('div', { style: { display: 'flex', flexDirection: 'column', flex: 1, height: '100%', background: 'var(--sacred-ivory, #faf8f4)' } }, props.children);
}

// Header — pass stringKey through to ugly-app Header for localization
export function Header(props: { stringKey?: string; text?: string; buttons?: unknown[] }) {
  if (props.text) return createElement(_Header, { stringKey: props.text, disableLocalization: true });
  return createElement(_Header, { stringKey: props.stringKey ?? '' });
}

// TextNormal — render text with localization
interface TextNormalProps {
  disableLocalization?: boolean;
  text?: string;
  stringKey?: string;
  size?: string;
  style?: Record<string, unknown>;
  numberOfLines?: number;
}
export function TextNormal(props: TextNormalProps) {
  const strings = (() => { try { return _useStrings(); } catch { return null; } })();
  const text = props.disableLocalization
    ? (props.text ?? props.stringKey ?? '')
    : (props.text ?? (props.stringKey && strings ? (strings[props.stringKey] ?? props.stringKey) : props.stringKey) ?? '');

  const s: Record<string, unknown> = { fontSize: props.size?.includes('small') ? 13 : props.size?.includes('large') ? 20 : 15, fontWeight: props.size?.includes('Bold') ? '600' : 'normal', ...props.style };
  if (props.numberOfLines) {
    s.overflow = 'hidden';
    s.display = '-webkit-box';
    s.WebkitLineClamp = props.numberOfLines;
    s.WebkitBoxOrient = 'vertical';
  }
  return createElement('span', { style: s as Record<string, string> }, text);
}

// IconNormal — render SVG icon or placeholder; handles both string icons and component icons
 
export function IconNormal(props: { icon?: unknown; style?: CSSProperties; color?: string }) {
  const iconStyle = { display: 'inline-block', width: 24, height: 24, ...props.style };
  if (props.icon && typeof props.icon === 'function') {
    // It's a React component, render it with createElement to avoid JSX in .ts file
    const { icon: _icon, ...rest } = props;
    return createElement(props.icon as React.ComponentType<Record<string, unknown>>, { style: { ...iconStyle, color: props.color } });
  }
  return createElement('span', { style: iconStyle }, (props.icon as string) ?? '');
}

// ButtonNormal — map to ugly-app Button with localization
 
export function ButtonNormal(props: any) {
  if (props.stringKey && !props.text) {
    return createElement(_Button, { stringKey: props.stringKey, onClick: props.onPress ?? noop, disabled: props.disabled ?? false });
  }
  return createElement(_Button, { onClick: props.onPress ?? noop, disabled: props.disabled ?? false }, props.text ?? props.stringKey ?? '');
}
export type ButtonT = string;

// PressableOpacity
export function PressableOpacity(props: { onPress?: () => void; children?: ReactNode; style?: CSSProperties }) {
  return createElement('div', { onClick: props.onPress, style: { cursor: 'pointer', ...props.style } }, props.children);
}

export const BigButton = ButtonNormal;
export function BlurViewBackground(props: { children?: ReactNode }) { return createElement('div', null, props.children); }
export { _Image as Image };

// SearchInput — monolith pages use onValueChanged + placeholderKey
 
export function SearchInput(props: any) {
   
  const strings = (() => { try { return _useStrings(); } catch { return null; } })();
  const onChange = props.onValueChanged ?? props.onChangeText ?? noop;
  // Resolve placeholderKey through localization
  const rawPlaceholder = props.placeholder ?? props.placeholderKey ?? props.stringKey ?? 'Search...';
  const placeholder = strings?.[rawPlaceholder] ?? rawPlaceholder;
  return createElement('input', {
    type: 'text',
    value: props.value ?? '',
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
    placeholder,
    'data-id': 'search-input',
    style: {
      width: '100%', padding: '10px 14px', borderRadius: 8, fontSize: 15,
      border: '1px solid var(--app-border, #d1d5db)', outline: 'none',
      background: 'var(--app-surface, #f8fafc)', boxSizing: 'border-box' as const,
    },
  });
}

export const FileCell = DummyComponent;
export const FileItem = DummyComponent;

// Setting components — use ugly-app SettingGroup + simple HTML for toggles
export { _SettingGroup as SettingGroup };
 
export function SettingButton(props: any) {
   
  const strings = (() => { try { return _useStrings(); } catch { return null; } })();
  const label = props.text ?? (props.stringKey && strings ? (strings[props.stringKey] ?? props.stringKey) : props.stringKey) ?? '';
  const value = props.value ?? '';
  return createElement('div', {
    onClick: props.onPress,
    style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', cursor: 'pointer', borderBottom: '1px solid var(--app-border, #e5e7eb)' },
  },
    createElement('span', { style: { fontWeight: 500 } }, label),
    value !== '' && createElement('span', { style: { opacity: 0.5, fontSize: 13 } }, String(value)),
  );
}
 
export function SettingBooleanInput(props: any) {
  const strings = (() => { try { return _useStrings(); } catch { return null; } })();
  const label = props.text ?? (props.stringKey && strings ? (strings[props.stringKey] ?? props.stringKey) : props.stringKey) ?? '';
  return createElement('label', { style: { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', cursor: 'pointer' } },
    createElement('input', { type: 'checkbox', checked: !!props.value, onChange: () => props.onValueChange?.(!props.value) }),
    createElement('span', null, label),
  );
}
 
export function SettingEnumInput(props: any) {
   
  const strings = (() => { try { return _useStrings(); } catch { return null; } })();
  const label = props.text ?? (props.stringKey && strings ? strings[props.stringKey] ?? props.stringKey : props.stringKey) ?? '';
  return createElement('label', { style: { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0' } },
    createElement('span', null, label),
    createElement('select', { value: props.value ?? '', onChange: (e: { target: { value: string } }) => props.onValueChange?.(e.target.value) },
      (props.options ?? []).map((o: { key: string; label: string }) => createElement('option', { key: o.key, value: o.key }, o.label)),
    ),
  );
}
export function SettingTextInput(props: { stringKey?: string; text?: string; value?: string; onChangeText?: (v: string) => void }) {
  return createElement(_Input, { label: props.text ?? props.stringKey ?? '', value: props.value ?? '', onChange: props.onChangeText ?? noop });
}
export function ScrollViewWithPageData(props: { children?: ReactNode }) {
  return createElement(_SimpleScrollView, null, props.children);
}
export interface MenuRect { x: number; y: number; width: number; height: number }
export const showMenu = noop;
// showContentPopup — render content in a modal overlay
 
export function showContentPopup(opts: any): void {
  const app = getAppOrNull();
  if (app?.showPopup && opts?.content) {
    app.showPopup(opts.content);
  }
}
export const showPagePopup = noop;
export const showConfirmationPopup = noop;
export const showLoginPopup = noop;
export { _alertShowMessage as alertShowMessage };
// alertShowError — handle monolith's { global, error } signature
export function alertShowError(opts: { global?: unknown; error?: unknown } | unknown): void {
  let message = 'An error occurred';
  if (opts && typeof opts === 'object' && 'error' in opts) {
    const err = (opts as { error?: unknown }).error;
    if (err instanceof Error) message = err.message;
    else if (typeof err === 'string') message = err;
    else if (err && typeof err === 'object' && 'message' in err) message = String((err as { message: unknown }).message);
    else message = String(err);
  } else if (opts instanceof Error) {
    message = opts.message;
  } else if (typeof opts === 'string') {
    message = opts;
  }
  _alertShowError(message);
}
export const AppTabPicker = DummyComponent;
export interface AuthPageModule { Page: unknown }

// Persist conversation messages across tab switches AND app restarts (localStorage)
import { ChatView, ChatTextInput } from 'ugly-app/conversation/client';
import { BookOpen as _BookOpenIcon } from 'lucide-react';
import type { ChatMessage as _ChatMessage } from 'ugly-app/conversation/shared';

const CHAT_STORAGE_KEY = 'bahai-chat-history';
function _loadChatHistory(): Map<string, _ChatMessage[]> {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (raw) {
      const obj = JSON.parse(raw) as Record<string, _ChatMessage[]>;
      return new Map(Object.entries(obj));
    }
  } catch { /* ignore */ }
  return new Map();
}
function _saveChatHistory(map: Map<string, _ChatMessage[]>): void {
  try {
    const obj: Record<string, _ChatMessage[]> = {};
    map.forEach((v, k) => { obj[k] = v.slice(-100); });
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(obj));
  } catch { /* ignore */ }
}
const _chatHistory = _loadChatHistory();
let _msgCounter = Date.now();

// ConversationTab — uses ChatView with markdown support
 
export function ConversationTab(props: { conversationId: string; joinChat?: boolean; [key: string]: any }) {
  const app = getAppOrNull();
  const userId = app?.userId ?? 'user';
   
  const [messages, setMessages] = _useState<_ChatMessage[]>(
    () => _chatHistory.get(props.conversationId) ?? [],
  );
   
   
  const [typingEntries, setTypingEntries] = _useState<any[]>([]);

  // Persist messages
   
  _useEffect(() => {
    if (messages.length > 0) {
      _chatHistory.set(props.conversationId, messages);
      _saveChatHistory(_chatHistory);
    }
  }, [messages, props.conversationId]);

  const handleSend = _useCallback((text: string) => {
    if (!text.trim() || !app?.socket) return;
    const now = Date.now();
    const userMsg: _ChatMessage = {
      id: `user-${++_msgCounter}`,
      conversationId: props.conversationId,
      userId,
      text,
      created: now,
      updated: now,
    };
    setMessages((prev) => [...prev, userMsg]);
    setTypingEntries([{ userId: 'ai', parentMessageId: null, start: Date.now(), futureMessageId: `ai-${_msgCounter + 1}` }]);

    (app.socket.request('bahaiAiChat' as never, {
      conversationId: props.conversationId,
      text,
    } as never) as Promise<{ text: string; conversationId: string }>)
      .then((response) => {
        setTypingEntries([]);
        if (response.text) {
          const aiMsg: _ChatMessage = {
            id: `ai-${++_msgCounter}`,
            conversationId: props.conversationId,
            userId: 'ai',
            text: response.text,
            created: Date.now(),
            updated: Date.now(),
          };
          setMessages((prev) => [...prev, aiMsg]);
        }
      })
      .catch((err: unknown) => {
        setTypingEntries([]);
        console.error('[ConversationTab] AI chat error:', err);
        const errMsg: _ChatMessage = {
          id: `err-${++_msgCounter}`,
          conversationId: props.conversationId,
          userId: 'ai',
          text: 'Sorry, an error occurred. Please try again.',
          created: Date.now(),
          updated: Date.now(),
        };
        setMessages((prev) => [...prev, errMsg]);
      });
  }, [app?.socket, props.conversationId, userId]);

  return createElement('div', {
    style: { display: 'flex', flexDirection: 'column', flex: 1, height: '100%', overflow: 'hidden' },
    'data-id': 'chat-container',
  },
    messages.length === 0 && createElement('div', { style: { textAlign: 'center', paddingTop: 64, paddingBottom: 24 } },
      createElement('div', { style: { width: 48, height: 48, margin: '0 auto 16px', borderRadius: '50%', background: 'linear-gradient(135deg, #6b2c3e, #8a3c52)', display: 'flex', alignItems: 'center', justifyContent: 'center' } },
        createElement(_BookOpenIcon, { size: 22, color: '#faf8f4', strokeWidth: 1.5 }),
      ),
      createElement('p', { style: { fontSize: 20, fontWeight: 600, fontFamily: "'Cormorant Garamond', Georgia, serif", color: '#2c2418', marginBottom: 6 } }, "Bah\u00e1'\u00ed Research Assistant"),
      createElement('p', { style: { fontSize: 14, color: '#9c9488', lineHeight: 1.5, maxWidth: 320, margin: '0 auto' } }, 'Ask questions about the sacred texts and receive thoughtful, referenced responses.'),
    ),
    createElement(ChatView, {
      messages,
      userId,
      onSend: handleSend,
      typingEntries,
      getUser: (id: string) => id === 'ai' ? { id: 'ai', name: "Bah\u00e1'\u00ed Assistant" } : { id, name: 'You' },
    },
      createElement(ChatTextInput, { placeholder: 'Ask about the sacred texts\u2026', autoFocus: true }),
    ),
  );
}

// --- client/common/provider stubs ---
// Wire to real ugly-app context so monolith-lifted pages get the actual socket/user.
import { useApp, useStrings as _useStrings } from 'ugly-app/client';
// Note: useRouter is re-exported from './router' — monolith pages use the client/router.ts instance

function getAppOrNull() {
  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    return useApp();
  } catch {
    return null;
  }
}

 
export function useGlobal(): any {
  const app = getAppOrNull();
  return {
    push: (page: string, query?: Record<string, string>) => {
      const qs = query ? '?' + new URLSearchParams(query).toString() : '';
      window.location.href = `/${page}${qs}`;
    },
    strings: {},
    user: app?.user ?? null,
    socket: app?.socket ?? null,
    show: noop,
    requestPermission: async (type: string) => {
      if (type === 'messaging' && 'Notification' in window) {
        const result = await Notification.requestPermission();
        return result === 'granted' ? 'granted' : 'denied';
      }
      return 'granted';
    },
  };
}
 
export function useUser(): any {
  const app = getAppOrNull();
  return app?.user ?? { _id: '' };
}
 
export function useUserPrivate(): any {
  const app = getAppOrNull();
  return app?.user ?? {};
}
 
export function useSocketLoggedIn(): any {
  const app = getAppOrNull();
  if (app?.socket) return app.socket;
  return { request: asyncNoop, call: asyncNoop, getQuery: asyncNoop, getDocs: asyncNoop, getDoc: asyncNoop, emit: noop, on: noop, trackDocs: noop, trackDoc: noop };
}
export function useStrings(): StringTable {
   
  const strings = (() => { try { return _useStrings(); } catch { return null; } })();
  if (strings) return strings as unknown as StringTable;
  return new Proxy({} as StringTable, {
    get: (_target, prop) => String(prop),
  });
}
export function usePermissions(): Record<string, unknown> {
  return {};
}
export function useIsOnScreenKeyboardOpen(): boolean {
  return false;
}
export function getBrowserPref(_key: string): string | null {
  return null;
}
export function setBrowserPref(_key: string, _value: string): void {}
export function usePageData(): { data: Record<string, string>; set: (key: string, value: string) => void } {
  return { data: {}, set: noop };
}
// useLocation — real browser geolocation implementation
export function useLocation(_socket?: unknown, _storedLocation?: unknown): { location: { latitude: number; longitude: number } | null; loading: boolean; requestLocation: () => void } {
   
  const [loc, setLoc] = _useState(
    _storedLocation && typeof _storedLocation === 'object' && 'latitude' in _storedLocation
      ? _storedLocation as { latitude: number; longitude: number }
      : null,
  );
   
  const [loading, setLoading] = _useState(false);

  const requestLocation = () => {
    if (!navigator.geolocation) return;
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLoc({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }); setLoading(false); },
      () => { setLoading(false); },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  };

  // Auto-request on mount if no stored location
   
  _useEffect(() => {
    if (!loc && navigator.geolocation) requestLocation();
  }, []);  

  return { location: loc, loading, requestLocation };
}
export function buildTabDictionary(): Record<string, unknown> {
  return {};
}
export function useStateRef<T>(initial: T): [T, (v: T) => void, { current: T }] {
   
  const [value, setValue] = _useState(initial);
   
  const ref = _useRef(initial);
  const setter = _useCallback((v: T) => { ref.current = v; setValue(v); }, []);
  return [value, setter, ref];
}

// --- client/frontend stubs ---
export function setFeedbackContext(_key: string, _value: string): void {}
export function debugScheduledNotification(_msg: string): void {}

// fileSearch — calls the bahaiFileSearch API request
 
export async function fileSearch(socket: any, input: { mode?: string; query?: string; tags?: string[]; limit?: number; topK?: number; offset?: number; tagGroups?: string[][] }): Promise<{ results: FileSearchResult[]; hasMore: boolean }> {
  console.log('[fileSearch] called with:', JSON.stringify({ mode: input.mode, query: input.query, tags: input.tags, limit: input.topK ?? input.limit }));
  if (!socket?.request) { console.log('[fileSearch] no socket.request'); return { results: [], hasMore: false }; }
  try {
    const result = await socket.request('bahaiFileSearch' as never, {
      mode: input.mode ?? 'semantic',
      query: input.query ?? '',
      tags: input.tags ?? [],
      limit: input.topK ?? input.limit ?? 10,
    } as never) as { results: FileSearchResult[]; hasMore: boolean };
    console.log('[fileSearch] got', result.results?.length, 'results');
    return result;
  } catch (e) {
    console.error('[fileSearch] error:', e);
    return { results: [], hasMore: false };
  }
}

// filePinSet — no-op for now (pinning is a monolith feature)
 
export function filePinSet(..._args: any[]): Promise<void> {
  return Promise.resolve();
}

// --- client/assets stubs ---
export const bahaiAssistantImage = '';
export const bahaiFastImage = '';
export const bahaiHeroImage = '';
export const bahaiResearchImage = '';
