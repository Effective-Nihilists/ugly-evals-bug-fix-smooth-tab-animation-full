// @vitest-environment jsdom
import React from 'react';
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { act, render, cleanup } from '@testing-library/react';
import { SmoothTabContentAllActive } from '../../../client/components/SmoothTabContent';

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

async function waitFrames(n: number): Promise<void> {
  for (let i = 0; i < n; i++) {
    await act(async () => {
      await nextFrame();
    });
  }
}

describe('SmoothTabContentAllActive', () => {
  beforeEach(() => {
    // Force a deterministic rAF polyfill that always passes performance.now().
    globalThis.requestAnimationFrame = (cb) =>
      setTimeout(() => cb(performance.now()), 16) as unknown as number;
    globalThis.cancelAnimationFrame = (id) =>
      clearTimeout(id as unknown as NodeJS.Timeout);
  });

  afterEach(() => {
    cleanup();
  });

  it('animates the incoming tab opacity through intermediate values (no blink)', async () => {
    type TabId = 'a' | 'b';
    const tabs: TabId[] = ['a', 'b'];
    const tabDictionary = {
      a: { content: <div data-testid="content-a">A</div> },
      b: { content: <div data-testid="content-b">B</div> },
    };

    const { container, rerender } = render(
      <SmoothTabContentAllActive<TabId>
        tabs={tabs}
        tabDictionary={tabDictionary}
        selectedTab="a"
      />,
    );

    // Settle the initial mount animation so b starts at 0.
    await waitFrames(20);

    const wrappers = container.querySelectorAll<HTMLDivElement>(
      ':scope > div > div',
    );
    expect(wrappers.length).toBe(2);
    const tabBEl = wrappers[1]!;
    expect(parseFloat(tabBEl.style.opacity || '0')).toBeCloseTo(0, 2);

    // Switch to tab b — this should animate b's opacity from 0 → 1.
    rerender(
      <SmoothTabContentAllActive<TabId>
        tabs={tabs}
        tabDictionary={tabDictionary}
        selectedTab="b"
      />,
    );

    // Sample the opacity over several frames mid-animation.
    const samples: number[] = [];
    for (let i = 0; i < 8; i++) {
      await act(async () => {
        await nextFrame();
      });
      samples.push(parseFloat(tabBEl.style.opacity || '0'));
    }

    const intermediate = samples.filter((v) => v > 0.001 && v < 0.999);
    expect(
      intermediate.length,
      `expected at least one intermediate opacity sample, got ${JSON.stringify(samples)}`,
    ).toBeGreaterThan(0);

    // Animation should not have already snapped to 1 on the first observed frame.
    expect(samples[0]).toBeLessThan(0.999);

    // Final state after enough frames should be ~1.
    await waitFrames(40);
    expect(parseFloat(tabBEl.style.opacity || '0')).toBeCloseTo(1, 2);
  });
});
