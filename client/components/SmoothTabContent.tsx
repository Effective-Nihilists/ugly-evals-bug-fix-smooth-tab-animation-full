import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  easingFunctions,
  useAnimatedValue,
} from 'ugly-app/client';

interface TabData<K extends string> {
  id: K;
  content: React.ReactNode;
}

const DEBUG_ANIM = typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).has('debug_tab_anim');

function SmoothAnimatedTab<K extends string>({
  tab,
  selectedTab,
}: {
  tab: TabData<K>;
  selectedTab: K;
}) {
  const isSelected = tab.id === selectedTab;
  const hasBeenSelectedBefore = useRef(false);
  const opacityAnim = useAnimatedValue(hasBeenSelectedBefore.current ? (isSelected ? 1 : 0) : 0);
  const elRef = useRef<HTMLDivElement | null>(null);
  const boundRef = useRef(false);

  // After the first render where this tab is selected, mark it so future
  // selections start from the animated value rather than jumping to 1.
  useEffect(() => {
    if (isSelected) {
      hasBeenSelectedBefore.current = true;
    }
  }, [isSelected]);

  useLayoutEffect(() => {
    const el = elRef.current;
    if (!el) return;
    if (boundRef.current) return;
    boundRef.current = true;

    el.style.opacity = String(opacityAnim.current);
    if (DEBUG_ANIM) console.log(`[tab-anim] layoutEffect: tab=${tab.id} initialOpacity=${opacityAnim.current}`);

    const unsub = opacityAnim.subscribe((v) => {
      el.style.opacity = String(v);
    });

    return () => {
      unsub();
      boundRef.current = false;
    };
  }, [opacityAnim]);

  useEffect(() => {
    if (DEBUG_ANIM) {
      const target = isSelected ? 1 : 0;
      console.log(`[tab-anim] start: tab=${tab.id} isSelected=${isSelected} opacity ${opacityAnim.current.toFixed(3)} → ${target}`);
    }
    void opacityAnim.start(isSelected ? 1 : 0, {
      duration: 250,
      easing: easingFunctions.easeInOut,
      onUpdate: (v) => {
        if (DEBUG_ANIM) console.log(`[tab-anim] frame: tab=${tab.id} opacity=${v.toFixed(3)}`);
      },
      onRest: () => {
        if (DEBUG_ANIM) console.log(`[tab-anim] rest: tab=${tab.id} opacity=${opacityAnim.current.toFixed(3)}`);
      },
    });
  }, [isSelected, selectedTab, tab.id, opacityAnim]);

  return (
    <div
      ref={elRef}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        pointerEvents: isSelected ? 'auto' : 'none',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {tab.content}
    </div>
  );
}

export function SmoothTabContentAllActive<K extends string>(props: {
  tabDictionary: Partial<
    Record<
      K,
      {
        content: React.ReactNode;
      }
    >
  >;
  tabs: K[];
  selectedTab: K;
}) {
  const tabs = useMemo<TabData<K>[]>(
    () =>
      props.tabs.map((id) => {
        const tabData = props.tabDictionary[id];
        return {
          id,
          content: tabData?.content ?? <></>,
        };
      }),
    [props.tabDictionary, props.tabs],
  );

  return (
    <div style={{ flex: 1, position: 'relative' }}>
      {tabs.map((tab) => (
        <SmoothAnimatedTab
          key={tab.id}
          tab={tab}
          selectedTab={props.selectedTab}
        />
      ))}
    </div>
  );
}
