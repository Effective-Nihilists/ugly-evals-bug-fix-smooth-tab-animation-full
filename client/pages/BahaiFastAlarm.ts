// --- Capability detection ---

import { useEffect, useState } from 'react';

// Restore persisted capabilities immediately so values are available even if
// the native event fires before JS modules finish evaluating (race condition).
let _hasAlarmKit = false;
let _hasAndroidAlarm = false;
try {
  if (typeof sessionStorage !== 'undefined') {
    _hasAlarmKit = sessionStorage.getItem('_hasAlarmKit') === '1';
    _hasAndroidAlarm = sessionStorage.getItem('_hasAndroidAlarm') === '1';
  }
} catch {
  // sessionStorage unavailable (e.g. private browsing)
}

const _listeners = new Set<() => void>();

function _notifyListeners(): void {
  for (const listener of _listeners) {
    listener();
  }
}

/** Handle a native-capabilities event. Called from GlobalProvider on app init. */
export function handleNativeCapabilities(detail: {
  alarmKit?: boolean;
  androidAlarm?: boolean;
}): void {
  let changed = false;
  if (detail.alarmKit && !_hasAlarmKit) {
    _hasAlarmKit = true;
    changed = true;
    try {
      sessionStorage.setItem('_hasAlarmKit', '1');
    } catch {
      // ignore
    }
  }
  if (detail.androidAlarm && !_hasAndroidAlarm) {
    _hasAndroidAlarm = true;
    changed = true;
    try {
      sessionStorage.setItem('_hasAndroidAlarm', '1');
    } catch {
      // ignore
    }
  }
  if (changed) {
    _notifyListeners();
  }
}

// Also register a module-level listener as a safety net in case the event fires
// before GlobalProvider mounts (race between evaluateJavaScript and useEffect).
if (typeof window !== 'undefined') {
  window.addEventListener('native-capabilities', ((e: CustomEvent) => {
    handleNativeCapabilities(
      e.detail as { alarmKit?: boolean; androidAlarm?: boolean },
    );
  }) as EventListener);

  // Log AlarmKit cancel-all results from native for debugging
  window.addEventListener('fast-alarm-cancel-all-result', ((e: CustomEvent) => {
    const detail = e.detail as { success: boolean; cancelled: number };
    console.log('[BahaiFast] cancel-all-fast-alarms result', detail);
  }) as EventListener);

  // Log AlarmKit schedule results from native for debugging
  window.addEventListener('fast-alarm-result', ((e: CustomEvent) => {
    const detail = e.detail as {
      success: boolean;
      id: string;
      date?: string;
      error?: string;
    };
    if (detail.success) {
      console.log('[BahaiFast] AlarmKit scheduled OK', detail);
    } else {
      console.error('[BahaiFast] AlarmKit schedule failed', detail);
    }
  }) as EventListener);
}

/** Whether iOS AlarmKit (iOS 26+) is available. */
export function hasAlarmKit(): boolean {
  return _hasAlarmKit;
}

/** Whether Android native alarm is available. */
export function hasAndroidAlarm(): boolean {
  return _hasAndroidAlarm;
}

/** Whether any native alarm capability is available. */
export function hasNativeAlarm(): boolean {
  return _hasAlarmKit || _hasAndroidAlarm;
}

/**
 * React hook that returns whether native alarm support is available.
 * Re-renders the component when native-capabilities event fires.
 */
export function useNativeAlarm(): boolean {
  const [value, setValue] = useState(_hasAlarmKit || _hasAndroidAlarm);

  useEffect(() => {
    // Sync in case it changed between render and effect
    setValue(_hasAlarmKit || _hasAndroidAlarm);
    const listener = () => {
      setValue(_hasAlarmKit || _hasAndroidAlarm);
    };
    _listeners.add(listener);
    return () => {
      _listeners.delete(listener);
    };
  }, []);

  return value;
}

// --- AlarmKit bridge (iOS 26+) ---

function scheduleAlarmKit(opts: {
  id: string;
  date: string; // ISO 8601
  title: string;
  body: string;
  uri: string;
}): void {
  const json = JSON.stringify(opts);
  const w = window as {
    webkit?: {
      messageHandlers?: {
        'schedule-fast-alarm'?: { postMessage: (x: string) => void };
      };
    };
  };
  w.webkit?.messageHandlers?.['schedule-fast-alarm']?.postMessage(json);
}

function cancelAlarmKit(id: string): void {
  const json = JSON.stringify({ id });
  const w = window as {
    webkit?: {
      messageHandlers?: {
        'cancel-fast-alarm'?: { postMessage: (x: string) => void };
      };
    };
  };
  w.webkit?.messageHandlers?.['cancel-fast-alarm']?.postMessage(json);
}

function cancelAllAlarmKit(): void {
  const w = window as {
    webkit?: {
      messageHandlers?: {
        'cancel-all-fast-alarms'?: { postMessage: (x: string) => void };
      };
    };
  };
  w.webkit?.messageHandlers?.['cancel-all-fast-alarms']?.postMessage('{}');
}

// --- Android alarm bridge ---

function scheduleFastAlarmAndroid(opts: {
  id: string;
  title: string;
  body: string;
  delaySeconds: number;
}): void {
  const json = JSON.stringify({ ...opts, type: 'fast' });
  console.log('[BahaiFast] Android scheduleAlarm', {
    id: opts.id.slice(0, 8),
    delaySeconds: opts.delaySeconds,
    title: opts.title,
  });
  const a = window as {
    Android?: { scheduleAlarm?: (json: string) => void };
  };
  if (a.Android?.scheduleAlarm) {
    a.Android.scheduleAlarm(json);
  } else {
    console.error('[BahaiFast] Android.scheduleAlarm bridge not available');
  }
}

function cancelFastAlarmAndroid(id: string): void {
  console.log('[BahaiFast] Android cancelAlarm', { id: id.slice(0, 8) });
  const json = JSON.stringify({ id });
  const a = window as {
    Android?: { cancelAlarm?: (json: string) => void };
  };
  if (a.Android?.cancelAlarm) {
    a.Android.cancelAlarm(json);
  }
}

// --- Unified interface ---

/**
 * Schedule a Fast alarm at the given time.
 * iOS: uses AlarmKit (system-level, survives app kill).
 * Android: uses native foreground service with fullScreenIntent.
 * Web: no-op (relies on server push).
 */
export function scheduleFastAlarm(opts: {
  alarmTimeMs: number;
  title: string;
  body: string;
  uri?: string;
}): string {
  const id = crypto.randomUUID();
  const delayMs = opts.alarmTimeMs - Date.now();
  console.log('[BahaiFast] scheduleFastAlarm', {
    id: id.slice(0, 8),
    delayMs,
    alarmKit: _hasAlarmKit,
    android: _hasAndroidAlarm,
    title: opts.title,
  });
  if (_hasAlarmKit) {
    scheduleAlarmKit({
      id,
      date: new Date(opts.alarmTimeMs).toISOString(),
      title: opts.title,
      body: opts.body,
      uri: opts.uri ?? '',
    });
  } else if (_hasAndroidAlarm) {
    const delaySeconds = Math.max(
      0,
      Math.floor((opts.alarmTimeMs - Date.now()) / 1000),
    );
    scheduleFastAlarmAndroid({
      id,
      title: opts.title,
      body: opts.body,
      delaySeconds,
    });
  }
  return id;
}

/** Cancel a previously scheduled Fast alarm. */
export function cancelFastAlarm(id: string): void {
  if (_hasAlarmKit) {
    cancelAlarmKit(id);
  } else if (_hasAndroidAlarm) {
    cancelFastAlarmAndroid(id);
  }
}

/** Cancel ALL previously scheduled Fast alarms (purges stale alarms from prior sessions). */
export function cancelAllFastAlarms(): void {
  if (_hasAlarmKit) {
    cancelAllAlarmKit();
  }
}
