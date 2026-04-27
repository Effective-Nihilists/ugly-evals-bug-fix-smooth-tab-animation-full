// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { act } from 'react';

// ---------------------------------------------------------------------------
// Mock ugly-app/client
//
// useAnimatedValue is mocked as a proper React hook (calls useRef internally
// so state survives re-renders). The start() implementation emits
// synchronous intermediate frames so the subscription updates el.style.opacity
// through intermediate values — letting the spy below verify smooth animation.
// ---------------------------------------------------------------------------
vi.mock('ugly-app/client', async () => {
  const { useRef } = await import('react');

  return {
    useAnimatedValue: (initial: number) => {
      // useRef called here runs inside the component's render cycle, so it
      // correctly obeys the rules of hooks and persists across re-renders.
      const ref = useRef<{ val: number; subs: Array<(v: number) => void> } | null>(null);
      if (!ref.current) {
        ref.current = { val: initial, subs: [] };
      }
      const state = ref.current;

      return {
        get current(): number {
          return state.val;
        },
        subscribe(fn: (v: number) => void): () => void {
          state.subs.push(fn);
          return () => {
            const idx = state.subs.indexOf(fn);
            if (idx >= 0) state.subs.splice(idx, 1);
          };
        },
        start(
          target: number,
          opts?: {
            duration?: number;
            easing?: unknown;
            onUpdate?: (v: number) => void;
            onRest?: () => void;
          },
        ): Promise<void> {
          const from = state.val;
          // Emit four intermediate animation frames (t = 0.2, 0.4, 0.6, 0.8)
          // so that the opacity passes through values strictly between 0 and 1.
          for (const t of [0.2, 0.4, 0.6, 0.8]) {
            state.val = from + (target - from) * t;
            state.subs.forEach((s) => s(state.val));
            opts?.onUpdate?.(state.val);
          }
          state.val = target;
          state.subs.forEach((s) => s(target));
          opts?.onRest?.();
          return Promise.resolve();
        },
      };
    },
    easingFunctions: { easeInOut: (t: number) => t },
  };
});

// Import AFTER vi.mock so the module picks up the mock
import { SmoothTabContentAllActive } from '../../../client/components/SmoothTabContent';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type Tab = 'home' | 'prayers';
const TABS: Tab[] = ['home', 'prayers'];
const TAB_DICT: Record<Tab, { content: React.ReactNode }> = {
  home: { content: React.createElement('span', { 'data-testid': 'home-content' }, 'Home') },
  prayers: { content: React.createElement('span', { 'data-testid': 'prayers-content' }, 'Prayers') },
};

function getTabEl(container: HTMLElement, tabId: Tab): HTMLDivElement {
  const el = container.querySelector(`[data-tab="${tabId}"]`) as HTMLDivElement | null;
  if (!el) throw new Error(`Tab element for "${tabId}" not found`);
  return el;
}

/** Spy on every value written to el.style.opacity and return the history array. */
function spyOnOpacity(el: HTMLElement): number[] {
  const history: number[] = [];
  const proto = Object.getPrototypeOf(el.style) as object;
  const descriptor =
    Object.getOwnPropertyDescriptor(proto, 'opacity') ??
    Object.getOwnPropertyDescriptor(el.style, 'opacity');

  Object.defineProperty(el.style, 'opacity', {
    configurable: true,
    get() {
      return descriptor?.get ? descriptor.get.call(this) : '';
    },
    set(v: string) {
      history.push(parseFloat(v));
      if (descriptor?.set) descriptor.set.call(this, v);
    },
  });
  return history;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('SmoothTabContentAllActive', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  async function renderWith(selected: Tab) {
    await act(async () => {
      root.render(
        React.createElement(SmoothTabContentAllActive<Tab>, {
          tabs: TABS,
          tabDictionary: TAB_DICT,
          selectedTab: selected,
        }),
      );
    });
  }

  it('renders both tabs; selected tab is visible, other is hidden', async () => {
    await renderWith('home');

    const homeEl = getTabEl(container, 'home');
    const prayersEl = getTabEl(container, 'prayers');

    expect(parseFloat(homeEl.style.opacity)).toBeCloseTo(1, 1);
    expect(parseFloat(prayersEl.style.opacity)).toBeCloseTo(0, 1);
  });

  it('incoming tab passes through intermediate opacity values (no blink)', async () => {
    await renderWith('home');

    const prayersEl = getTabEl(container, 'prayers');
    const opacityHistory = spyOnOpacity(prayersEl);

    // Switch to prayers — this triggers the useEffect which calls
    // opacityAnim.start(1). Our mock emits intermediate frames synchronously,
    // updating el.style.opacity via the subscription on each frame.
    await renderWith('prayers');

    // The animation must have produced intermediate values between 0 and 1.
    const hasIntermediate = opacityHistory.some((v) => v > 0 && v < 1);
    expect(
      hasIntermediate,
      `Expected intermediate opacity values but got: [${opacityHistory.join(', ')}]`,
    ).toBe(true);

    // And should finish at full opacity.
    expect(opacityHistory.at(-1)).toBeCloseTo(1, 5);
  });

  it('outgoing tab fades through intermediate opacity values', async () => {
    await renderWith('home');

    const homeEl = getTabEl(container, 'home');
    const opacityHistory = spyOnOpacity(homeEl);

    await renderWith('prayers');

    const hasIntermediate = opacityHistory.some((v) => v > 0 && v < 1);
    expect(
      hasIntermediate,
      `Expected intermediate opacity values but got: [${opacityHistory.join(', ')}]`,
    ).toBe(true);

    // Home should finish faded out.
    expect(opacityHistory.at(-1)).toBeCloseTo(0, 5);
  });

  it('switching back restores the original tab through intermediate values', async () => {
    await renderWith('home');
    await renderWith('prayers');

    const homeEl = getTabEl(container, 'home');
    const opacityHistory = spyOnOpacity(homeEl);

    await renderWith('home');

    const hasIntermediate = opacityHistory.some((v) => v > 0 && v < 1);
    expect(
      hasIntermediate,
      `Expected intermediate opacity values on return but got: [${opacityHistory.join(', ')}]`,
    ).toBe(true);
    expect(opacityHistory.at(-1)).toBeCloseTo(1, 5);
  });
});
