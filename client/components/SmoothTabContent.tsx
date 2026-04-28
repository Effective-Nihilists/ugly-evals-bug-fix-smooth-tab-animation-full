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
  const isFirstRender = useRef(true);
  const opacityAnim = useAnimatedValue(0);
  const elRef = useRef<HTMLDivElement | null>(null);
  const boundRef = useRef(false);

  useLayoutEffect(() => {
    const el = elRef.current;
    if (!el) return;
    if (boundRef.current) return;
    boundRef.current = true;

    const initialOpacity = isFirstRender.current && isSelected ? 1 : 0;
    opacityAnim.current = initialOpacity;
    el.style.opacity = String(initialOpacity);
    console.log(`[tab-anim] init: tab=${tab.id} isSelected=${isSelected} initialOpacity=${initialOpacity}`);

    const unsub = opacityAnim.subscribe((v) => {
      el.style.opacity = String(v);
    });

    return () => {
      unsub();
      boundRef.current = false;
    };
  }, [opacityAnim]);

  useEffect(() => {
    isFirstRender.current = false;
    const target = isSelected ? 1 : 0;
    console.log(`[tab-anim] start: tab=${tab.id} isSelected=${isSelected} opacity ${opacityAnim.current.toFixed(3)} → ${target}`);
    void opacityAnim.start(target, {
      duration: 250,
      easing: easingFunctions.easeInOut,
      onUpdate: (v) => {
        console.log(`[tab-anim] frame: tab=${tab.id} opacity=${v.toFixed(3)}`);
      },
      onRest: () => {
        console.log(`[tab-anim] rest: tab=${tab.id} opacity=${opacityAnim.current.toFixed(3)}`);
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
