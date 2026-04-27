// @ts-nocheck
/* eslint-disable */
// TODO: Fix monolith imports — lifted from monolith, needs adaptation to ugly-app
import {
  bahaiFastAlarmSettingsGet,
  bahaiFastAlarmSettingsSet,
  bahaiFastSunTimes,
} from './BahaiFast';
import { debugScheduledNotification } from 'client/frontend/Debug';
import { useCallback, useEffect, useRef, useState } from 'react';
import { gearFillIcon, notificationIcon } from 'shared/AppIcons';
import {
  BahaiFastAlarmSettings,
  BahaiFastSunTimesOutput,
  DailyPrayerType,
  getDaysUntilFast,
  isBahaiFastDay,
  isPrayerTimePreset,
  PrayerTimeSetting,
} from 'shared/bahai/BahaiFast';
import { getSunTimes } from 'shared/bahai/SunCalc';
import { style } from 'shared/DefaultStyle';
import { isDefined } from 'shared/Helper';
import { StringTable } from 'shared/lang/StringTable';
import { getPublicUriForPage } from 'shared/URL';
import { isDebugOrAdmin } from 'shared/UserPrivate';

import { ButtonNormal, ButtonT } from '../components/ButtonNormal';
import { Header } from '../components/Header';
import { IconNormal } from '../components/IconNormal';

import { Loading, SimpleScrollView, useScrollPadding } from 'ugly-app/client';
import { alertShowError, alertShowMessage } from '../components/AlertInternal';
import { showPagePopup } from '../components/MainPagePopup';
import { SettingBooleanInput } from '../components/SettingBooleanInput';
import { SettingEnumInput } from '../components/SettingEnumInput';
import { SettingGroup } from '../components/SettingGroup';
import { TextNormal } from '../components/TextNormal';
import { View } from '../components/View';
import {
  useGlobal,
  usePermissions,
  useSocketLoggedIn,
  useStrings,
  useUserPrivate,
} from '../provider/GlobalContext';
import { useLocation } from '../provider/LocationState';
import {
  cancelAllFastAlarms,
  cancelFastAlarm,
  hasAlarmKit,
  hasAndroidAlarm,
  hasNativeAlarm,
  scheduleFastAlarm,
  useNativeAlarm,
} from './BahaiFastAlarm';

const MINUTES_OPTIONS = [15, 30, 45, 60];
const DAILY_PRAYER_OPTIONS: DailyPrayerType[] = [
  'none',
  'short',
  'medium',
  'long',
];
const PRAYER_TIME_PRESETS: PrayerTimeSetting[] = [
  'sunrise',
  'noon',
  'sunset',
  'custom',
];

function dailyPrayerToString(
  value: DailyPrayerType,
  strings: StringTable,
): string {
  switch (value) {
    case 'none':
      return strings.bahaiDailyPrayerNone;
    case 'short':
      return strings.bahaiShortPrayer;
    case 'medium':
      return strings.bahaiMediumPrayer;
    case 'long':
      return strings.bahaiLongPrayer;
  }
}

function prayerTimePresetToString(
  value: PrayerTimeSetting,
  strings: StringTable,
): string {
  switch (value) {
    case 'sunrise':
      return strings.bahaiPrayerTimeSunrise;
    case 'noon':
      return strings.bahaiPrayerTimeNoon;
    case 'sunset':
      return strings.bahaiPrayerTimeSunset;
    default:
      return strings.bahaiPrayerTimeCustom;
  }
}

/** Get the dropdown preset for a PrayerTimeSetting value. Custom HH:MM → 'custom'. */
function getPresetForValue(value: PrayerTimeSetting): PrayerTimeSetting {
  if (isPrayerTimePreset(value)) return value;
  return 'custom';
}

/**
 * Convert a PrayerTimeSetting to a millisecond timestamp for the given day.
 * Presets use sun times; custom HH:MM values are parsed relative to the date
 * of the sunrise time.
 */
function prayerTimeToMs(
  time: PrayerTimeSetting,
  sunTimes: { sunrise: number; sunset: number },
): number {
  switch (time) {
    case 'sunrise':
      return sunTimes.sunrise;
    case 'noon':
      return (sunTimes.sunrise + sunTimes.sunset) / 2;
    case 'sunset':
      return sunTimes.sunset;
    default: {
      // Custom HH:MM — parse relative to the day of sunrise
      const parts = time.split(':');
      const hours = parseInt(parts[0] ?? '0', 10);
      const minutes = parseInt(parts[1] ?? '0', 10);
      const d = new Date(sunTimes.sunrise);
      d.setHours(hours, minutes, 0, 0);
      return d.getTime();
    }
  }
}

/** Inline time input for custom prayer times (HH:MM). */
function PrayerTimeInput(props: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <View
      style={{
        paddingTop: 8,
        paddingBottom: 8,
        paddingLeft: 16,
        paddingRight: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
      }}
    >
      <input
        type="time"
        value={props.value}
        onChange={(e) => {
          const target = e.target as HTMLInputElement;
          if (target.value) {
            props.onChange(target.value);
          }
        }}
        style={{
          fontSize: 16,
          borderRadius: 8,
          borderWidth: 1,
          borderStyle: 'solid',
          borderColor: 'var(--app-border)',
          backgroundColor: 'var(--app-input)',
          color: 'var(--app-foreground)',
          paddingTop: 6,
          paddingBottom: 6,
          paddingLeft: 10,
          paddingRight: 10,
        }}
      />
    </View>
  );
}

// Prayer file IDs for alarm navigation
const OBLIGATORY_PRAYER_FILE_ID = 'markdown_bahai-obligatory-prayer-fasting-en';
const FASTING_PRAYER_FILE_IDS = [
  'markdown_bahai-prayer-and-fasting-en',
  'markdown_bahai-obligatory-prayer-fasting-en',
  'markdown_bahai-the-importance-of-obligatory-prayer-and-fasting-en',
];

function getObligatoryPrayerUri(): string {
  return getPublicUriForPage('file', { path: OBLIGATORY_PRAYER_FILE_ID });
}

function getRandomFastingPrayerUri(): string {
  const fileId =
    FASTING_PRAYER_FILE_IDS[
      Math.floor(Math.random() * FASTING_PRAYER_FILE_IDS.length)
    ] ?? FASTING_PRAYER_FILE_IDS[0]!;
  return getPublicUriForPage('file', { path: fileId });
}

function minutesToString(value: number, _strings: StringTable): string {
  return `${value} min`;
}

// --- Sun Arc SVG Visualization ---

const ARC_WIDTH = 300;
const ARC_HEIGHT = 170;
const ARC_CX = ARC_WIDTH / 2;
const ARC_CY = ARC_HEIGHT - 20;
const ARC_RADIUS = 120;
const SUN_RADIUS = 14;
const MOON_RADIUS = SUN_RADIUS - 2;

function getMoonPhase(date: Date): number {
  // Returns 0-1: 0 = new moon, 0.5 = full moon, 1 = new moon
  const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14, 0);
  const SYNODIC_MONTH_MS = 29.53058770576 * 24 * 60 * 60 * 1000;
  const elapsed = date.getTime() - KNOWN_NEW_MOON;
  const cycles = elapsed / SYNODIC_MONTH_MS;
  return ((cycles % 1) + 1) % 1;
}

function getMoonPhasePath(
  cx: number,
  cy: number,
  r: number,
  phase: number,
): string {
  const top = cy - r;
  const bottom = cy + r;
  const trx = Math.abs(Math.cos(phase * 2 * Math.PI)) * r;

  if (phase < 0.01 || phase > 0.99) return '';
  if (phase > 0.49 && phase < 0.51) {
    return `M ${cx} ${top} A ${r} ${r} 0 1 1 ${cx} ${bottom} A ${r} ${r} 0 1 1 ${cx} ${top}`;
  }

  if (phase < 0.25) {
    // Waxing crescent: thin sliver on right
    return `M ${cx} ${top} A ${r} ${r} 0 0 1 ${cx} ${bottom} A ${trx} ${r} 0 0 0 ${cx} ${top}`;
  } else if (phase < 0.5) {
    // Waxing gibbous: more than half lit on right
    return `M ${cx} ${top} A ${r} ${r} 0 0 1 ${cx} ${bottom} A ${trx} ${r} 0 0 1 ${cx} ${top}`;
  } else if (phase < 0.75) {
    // Waning gibbous: more than half lit on left
    return `M ${cx} ${top} A ${r} ${r} 0 0 0 ${cx} ${bottom} A ${trx} ${r} 0 0 0 ${cx} ${top}`;
  } else {
    // Waning crescent: thin sliver on left
    return `M ${cx} ${top} A ${r} ${r} 0 0 0 ${cx} ${bottom} A ${trx} ${r} 0 0 1 ${cx} ${top}`;
  }
}

function SunArcVisualization(props: {
  sunrise: number;
  sunset: number;
  now: number;
  isFastDay: boolean;
}) {
  const { sunrise, sunset, now } = props;
  const strings = useStrings();

  // Calculate sun position (0 = sunrise, 1 = sunset)
  const dayProgress = Math.max(
    0,
    Math.min(1, (now - sunrise) / (sunset - sunrise)),
  );
  const isDay = now >= sunrise && now <= sunset;

  // Night: calculate moon position along the arc (0 = sunset, 1 = next sunrise)
  let nightProgress = 0;
  if (!isDay) {
    if (now > sunset) {
      const nextSunrise = sunrise + 24 * 60 * 60 * 1000;
      nightProgress = (now - sunset) / (nextSunrise - sunset);
    } else {
      const prevSunset = sunset - 24 * 60 * 60 * 1000;
      nightProgress = (now - prevSunset) / (sunrise - prevSunset);
    }
    nightProgress = Math.max(0, Math.min(1, nightProgress));
  }
  const moonAngle = Math.PI - nightProgress * Math.PI;
  const moonX = ARC_CX + ARC_RADIUS * Math.cos(moonAngle);
  const moonY = ARC_CY - ARC_RADIUS * Math.sin(moonAngle);
  const moonPhase = getMoonPhase(new Date(now));
  const moonLitPath = getMoonPhasePath(moonX, moonY, MOON_RADIUS, moonPhase);

  // Sun position on the arc (left = sunrise, right = sunset)
  const angle = Math.PI - dayProgress * Math.PI;
  const sunX = ARC_CX + ARC_RADIUS * Math.cos(angle);
  const sunY = ARC_CY - ARC_RADIUS * Math.sin(angle);

  // Arc path (semicircle from left to right)
  const arcStartX = ARC_CX - ARC_RADIUS;
  const arcEndX = ARC_CX + ARC_RADIUS;

  // Daylight arc (filled portion)
  const progressAngle = Math.PI - dayProgress * Math.PI;
  const progressX = ARC_CX + ARC_RADIUS * Math.cos(progressAngle);
  const progressY = ARC_CY - ARC_RADIUS * Math.sin(progressAngle);
  // Arc along the semicircle is always ≤ 180°, so large-arc-flag is always 0
  const largeArc = 0;

  // Format times
  const sunriseTime = new Date(sunrise).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  const sunsetTime = new Date(sunset).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  // Background gradient colors based on time of day
  const skyGradient = isDay
    ? { top: '#87CEEB', bottom: '#E8F4FD' }
    : { top: '#1a1a3e', bottom: '#2d2d5e' };

  const fastingStatus = props.isFastDay
    ? isDay
      ? strings.bahaiFastFasting
      : strings.bahaiFastNotFasting
    : null;

  return (
    <View
      style={{
        alignItems: 'center',
        borderRadius: 20,
        overflow: 'clip',
        paddingTop: 24,
        paddingBottom: 16,
        paddingLeft: 16,
        paddingRight: 16,
        background: `linear-gradient(180deg, ${skyGradient.top} 0%, ${skyGradient.bottom} 100%)`,
      }}
    >
      <svg
        width={ARC_WIDTH}
        height={ARC_HEIGHT}
        viewBox={`0 0 ${ARC_WIDTH} ${ARC_HEIGHT}`}
        style={{ overflow: 'visible' }}
      >
        {/* Dashed arc track */}
        <path
          d={`M ${arcStartX} ${ARC_CY} A ${ARC_RADIUS} ${ARC_RADIUS} 0 0 1 ${arcEndX} ${ARC_CY}`}
          fill="none"
          stroke={isDay ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.15)'}
          strokeWidth="2"
          strokeDasharray="6 4"
        />

        {/* Filled daylight arc (only if day) */}
        {isDay && dayProgress > 0.01 && (
          <path
            d={`M ${arcStartX} ${ARC_CY} A ${ARC_RADIUS} ${ARC_RADIUS} 0 ${largeArc} 1 ${progressX} ${progressY}`}
            fill="none"
            stroke="#FFD700"
            strokeWidth="3"
            strokeLinecap="round"
          />
        )}

        {/* Night progress arc */}
        {!isDay && nightProgress > 0.01 && (
          <path
            d={`M ${arcStartX} ${ARC_CY} A ${ARC_RADIUS} ${ARC_RADIUS} 0 0 1 ${moonX} ${moonY}`}
            fill="none"
            stroke="rgba(200, 220, 255, 0.3)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        )}

        {/* Horizon line */}
        <line
          x1={arcStartX - 15}
          y1={ARC_CY}
          x2={arcEndX + 15}
          y2={ARC_CY}
          stroke={isDay ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.2)'}
          strokeWidth="1"
        />

        {/* Sun / Moon */}
        {isDay ? (
          <>
            {/* Sun glow */}
            <circle
              cx={sunX}
              cy={sunY}
              r={SUN_RADIUS + 8}
              fill="rgba(255, 200, 50, 0.2)"
            />
            <circle
              cx={sunX}
              cy={sunY}
              r={SUN_RADIUS + 4}
              fill="rgba(255, 200, 50, 0.3)"
            />
            {/* Sun body */}
            <circle cx={sunX} cy={sunY} r={SUN_RADIUS} fill="#FFD700" />
          </>
        ) : (
          <>
            {/* Moon glow */}
            <circle
              cx={moonX}
              cy={moonY}
              r={MOON_RADIUS + 6}
              fill="rgba(200, 220, 255, 0.15)"
            />
            {/* Moon base (dark side, faintly visible) */}
            <circle
              cx={moonX}
              cy={moonY}
              r={MOON_RADIUS}
              fill="rgba(200, 220, 255, 0.2)"
            />
            {/* Moon lit portion (phase) */}
            {moonLitPath !== '' && <path d={moonLitPath} fill="#C8DCFF" />}
          </>
        )}

        {/* Sunrise marker */}
        <circle
          cx={arcStartX}
          cy={ARC_CY}
          r={4}
          fill={isDay ? '#FFD700' : 'rgba(255,255,255,0.4)'}
        />

        {/* Sunset marker */}
        <circle
          cx={arcEndX}
          cy={ARC_CY}
          r={4}
          fill={isDay ? '#FF8C00' : 'rgba(255,255,255,0.4)'}
        />
      </svg>

      {/* Time labels */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          width: ARC_WIDTH + 20,
          paddingTop: 4,
        }}
      >
        <View style={{ alignItems: 'center' }}>
          <TextNormal
            text={sunriseTime}
            disableLocalization
            size="smallBold"
            color={isDay ? '#333' : '#C8DCFF'}
          />
          <TextNormal
            stringKey="bahaiFastSunrise"
            size="smallNormal"
            color={isDay ? '#666' : '#8899BB'}
          />
        </View>
        <View style={{ alignItems: 'center' }}>
          <TextNormal
            text={sunsetTime}
            disableLocalization
            size="smallBold"
            color={isDay ? '#333' : '#C8DCFF'}
          />
          <TextNormal
            stringKey="bahaiFastSunset"
            size="smallNormal"
            color={isDay ? '#666' : '#8899BB'}
          />
        </View>
      </View>

      {/* Fasting status */}
      {isDefined(fastingStatus) && (
        <View
          style={{
            marginTop: 12,
            paddingTop: 6,
            paddingBottom: 6,
            paddingLeft: 16,
            paddingRight: 16,
            borderRadius: 12,
            backgroundColor: isDay
              ? 'rgba(255, 140, 0, 0.2)'
              : 'rgba(100, 200, 100, 0.2)',
          }}
        >
          <TextNormal
            text={fastingStatus}
            disableLocalization
            size="mediumBold"
            color={isDay ? '#CC6600' : '#66CC66'}
          />
        </View>
      )}
    </View>
  );
}

// --- Countdown display ---

function formatCountdown(diffMs: number): string {
  if (diffMs <= 0) return '0s';
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);
  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  return `${seconds}s`;
}

function CountdownPanel(props: {
  sunrise: number;
  sunset: number;
  now: number;
}) {
  const { sunrise, sunset, now } = props;
  const strings = useStrings();
  const isDay = now >= sunrise && now <= sunset;
  const isBeforeSunrise = now < sunrise;

  let countdownMs: number;
  let labelKey: 'bahaiFastUntilSunrise' | 'bahaiFastUntilSunset';

  if (isBeforeSunrise) {
    countdownMs = sunrise - now;
    labelKey = 'bahaiFastUntilSunrise';
  } else if (isDay) {
    countdownMs = sunset - now;
    labelKey = 'bahaiFastUntilSunset';
  } else {
    // After sunset — show time until next sunrise (approximate: add 1 day)
    countdownMs = sunrise + 24 * 60 * 60 * 1000 - now;
    labelKey = 'bahaiFastUntilSunrise';
  }

  return (
    <View
      style={{
        alignItems: 'center',
        paddingTop: 16,
        paddingBottom: 16,
        borderRadius: 16,
        background: 'var(--app-main)',
      }}
    >
      <TextNormal
        text={formatCountdown(countdownMs)}
        disableLocalization
        size="extraExtraLargeBold"
      />
      <TextNormal
        text={strings[labelKey]}
        disableLocalization
        size="mediumNormal"
        style={{ opacity: 0.6 }}
      />
    </View>
  );
}

// --- Next Alarm Display ---

function NextAlarmDisplay(props: {
  alarmSettings: BahaiFastAlarmSettings;
  sunTimes: BahaiFastSunTimesOutput;
  now: number;
  strings: StringTable;
}) {
  const { alarmSettings, sunTimes, now, strings } = props;

  const alarms: { timeMs: number; label: string }[] = [];

  if (alarmSettings.sunriseEnabled) {
    const timeMs =
      sunTimes.sunrise - alarmSettings.minutesBeforeSunrise * 60 * 1000;
    alarms.push({ timeMs, label: strings.bahaiSunriseAlarm });
  }

  if (alarmSettings.sunsetEnabled) {
    const timeMs =
      sunTimes.sunset - alarmSettings.minutesBeforeSunset * 60 * 1000;
    alarms.push({ timeMs, label: strings.bahaiSunsetAlarm });
  }

  switch (alarmSettings.dailyPrayerType) {
    case 'short':
      alarms.push({
        timeMs: prayerTimeToMs(
          alarmSettings.shortPrayerTime ?? 'noon',
          sunTimes,
        ),
        label: strings.bahaiShortPrayer,
      });
      break;
    case 'medium':
      alarms.push({
        timeMs: prayerTimeToMs(
          alarmSettings.mediumPrayerTime1 ?? 'sunset',
          sunTimes,
        ),
        label: strings.bahaiMediumPrayer,
      });
      alarms.push({
        timeMs: prayerTimeToMs(
          alarmSettings.mediumPrayerTime2 ?? 'noon',
          sunTimes,
        ),
        label: strings.bahaiMediumPrayer,
      });
      break;
    case 'long':
      alarms.push({
        timeMs: prayerTimeToMs(
          alarmSettings.longPrayerTime ?? 'sunrise',
          sunTimes,
        ),
        label: strings.bahaiLongPrayer,
      });
      break;
  }

  if (alarms.length === 0) return null;

  // Find the next upcoming alarm (first one after now)
  const upcoming = alarms
    .filter((a) => a.timeMs > now)
    .sort((a, b) => a.timeMs - b.timeMs);

  // Also include passed alarms for context
  const passed = alarms.filter((a) => a.timeMs <= now);

  return (
    <View style={{ paddingLeft: 16, paddingRight: 16, gap: 4 }}>
      {upcoming.map((alarm) => {
        const timeStr = new Date(alarm.timeMs).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });
        const diffMs = alarm.timeMs - now;
        const countdown = formatCountdown(diffMs);
        return (
          <TextNormal
            key={alarm.label}
            text={`${alarm.label}: ${timeStr} (${countdown})`}
            disableLocalization
            size="smallNormal"
            style={{ opacity: 0.7 }}
          />
        );
      })}
      {passed.map((alarm) => {
        const timeStr = new Date(alarm.timeMs).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });
        return (
          <TextNormal
            key={alarm.label}
            text={`${alarm.label}: ${timeStr} (${strings.bahaiAlarmPassed})`}
            disableLocalization
            size="smallNormal"
            style={{ opacity: 0.4 }}
          />
        );
      })}
    </View>
  );
}

// --- Main Home Tab ---

export function BahaiHomeTab() {
  const global = useGlobal();
  const socket = useSocketLoggedIn();
  const strings = useStrings();
  const scrollPadding = useScrollPadding();

  const settingsButtons: ButtonT[] = [
    {
      icon: gearFillIcon,
      onPress: () => {
        showPagePopup({ global, target: { page: 'bahaiSettings', query: {} } });
      },
    },
  ];
  const userPrivate = useUserPrivate();
  const permissions = usePermissions();
  const nativeAlarm = useNativeAlarm();
  const {
    location,
    loading: locationLoading,
    requestLocation,
  } = useLocation(socket, userPrivate.location);

  const [sunTimes, setSunTimes] = useState<BahaiFastSunTimesOutput | null>(
    null,
  );
  const [alarmSettings, setAlarmSettings] =
    useState<BahaiFastAlarmSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(Date.now());
  const alarmIdsRef = useRef<string[]>([]);
  const [scheduledAlarms, setScheduledAlarms] = useState<
    { id: string; timeMs: number; label: string }[]
  >([]);

  // Live clock tick
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      clearInterval(interval);
    };
  }, []);

  // Fetch sun times when location is available
  useEffect(() => {
    if (!isDefined(location)) return;

    const today = new Date();
    const dateStr = `${today.getFullYear()}-${String(
      today.getMonth() + 1,
    ).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    void bahaiFastSunTimes(socket, {
      latitude: location.latitude,
      longitude: location.longitude,
      date: dateStr,
    })
      .then((result) => {
        setSunTimes(result);
      })
      .catch((error: unknown) => {
        // Fallback: use client-side calculation.
        // Construct a UTC date from local calendar components so that
        // getSunTimes (which reads UTC components) computes for the
        // correct local day.
        const utcToday = new Date(
          Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()),
        );
        const clientSunTimes = getSunTimes(
          utcToday,
          location.latitude,
          location.longitude,
        );
        setSunTimes({
          sunrise: clientSunTimes.sunrise.getTime(),
          sunset: clientSunTimes.sunset.getTime(),
          isFastDay: isBahaiFastDay(utcToday),
          fastDayNumber: null,
          fastDaysRemaining: null,
          daysUntilFast: getDaysUntilFast(utcToday),
        });
        console.error('[BahaiFast] Failed to fetch sun times', error);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [location, socket]);

  // Fetch alarm settings
  useEffect(() => {
    void bahaiFastAlarmSettingsGet(socket)
      .then((result) => {
        setAlarmSettings(result);
      })
      .catch((error: unknown) => {
        console.error('[BahaiFast] Failed to fetch alarm settings', error);
      });
  }, [socket]);

  // Schedule native alarms for the next 14 days when settings change.
  // AlarmKit alarms survive app kill, so scheduling ahead ensures alarms
  // fire even if the user doesn't open the app for two weeks.
  const ALARM_DAYS_AHEAD = 14;

  useEffect(() => {
    if (
      !nativeAlarm ||
      !isDefined(alarmSettings) ||
      !alarmSettings.enabled ||
      !isDefined(sunTimes) ||
      !isDefined(location)
    ) {
      return;
    }

    // Cancel ALL AlarmKit alarms (including stale ones from previous sessions)
    cancelAllFastAlarms();
    alarmIdsRef.current = [];

    const currentNow = Date.now();
    const newAlarms: { id: string; timeMs: number; label: string }[] = [];

    const scheduleAlarm = (
      alarmTimeMs: number,
      title: string,
      body: string,
      label: string,
      uri?: string,
    ) => {
      if (alarmTimeMs <= currentNow) return;
      const id = scheduleFastAlarm({ alarmTimeMs, title, body, uri });
      alarmIdsRef.current.push(id);
      newAlarms.push({ id, timeMs: alarmTimeMs, label });
    };

    const today = new Date();
    for (let dayOffset = 0; dayOffset < ALARM_DAYS_AHEAD; dayOffset++) {
      // Construct date at UTC midnight of the local calendar date so that
      // getSunTimes (which reads getUTCFullYear/Month/Date) computes sunrise
      // for the correct local day regardless of timezone offset.
      const targetDate = new Date(
        Date.UTC(
          today.getFullYear(),
          today.getMonth(),
          today.getDate() + dayOffset,
        ),
      );
      // Skip days outside the Bahá'í Fast period (March 2-20)
      if (!isBahaiFastDay(targetDate)) continue;
      const daySunTimes =
        dayOffset === 0
          ? { sunrise: sunTimes.sunrise, sunset: sunTimes.sunset }
          : {
              sunrise: getSunTimes(
                targetDate,
                location.latitude,
                location.longitude,
              ).sunrise.getTime(),
              sunset: getSunTimes(
                targetDate,
                location.latitude,
                location.longitude,
              ).sunset.getTime(),
            };

      // Sunrise alarm → random fasting prayer
      if (alarmSettings.sunriseEnabled) {
        scheduleAlarm(
          daySunTimes.sunrise - alarmSettings.minutesBeforeSunrise * 60 * 1000,
          strings.bahaiSunriseAlarmTitle,
          strings.bahaiSunriseAlarmBody,
          strings.bahaiSunriseAlarm,
          getRandomFastingPrayerUri(),
        );
      }

      // Sunset alarm → random fasting prayer
      if (alarmSettings.sunsetEnabled) {
        scheduleAlarm(
          daySunTimes.sunset - alarmSettings.minutesBeforeSunset * 60 * 1000,
          strings.bahaiSunsetAlarmTitle,
          strings.bahaiSunsetAlarmBody,
          strings.bahaiSunsetAlarm,
          getRandomFastingPrayerUri(),
        );
      }

      // Daily Obligatory Prayer → obligatory prayer compilation
      switch (alarmSettings.dailyPrayerType) {
        case 'short':
          // Short: recited between noon and sunset — configurable time
          scheduleAlarm(
            prayerTimeToMs(
              alarmSettings.shortPrayerTime ?? 'noon',
              daySunTimes,
            ),
            strings.bahaiShortPrayerAlarmTitle,
            strings.bahaiShortPrayerAlarmBody,
            strings.bahaiShortPrayer,
            getObligatoryPrayerUri(),
          );
          break;
        case 'medium':
          // Medium: recited 3x — morning, midday, evening
          scheduleAlarm(
            prayerTimeToMs(
              alarmSettings.mediumPrayerTime1 ?? 'sunrise',
              daySunTimes,
            ),
            strings.bahaiMediumPrayerAlarmTitle,
            strings.bahaiMediumPrayerAlarmBody,
            strings.bahaiMediumPrayer,
            getObligatoryPrayerUri(),
          );
          scheduleAlarm(
            prayerTimeToMs(
              alarmSettings.mediumPrayerTime2 ?? 'noon',
              daySunTimes,
            ),
            strings.bahaiMediumPrayerAlarmTitle,
            strings.bahaiMediumPrayerAlarmBody,
            strings.bahaiMediumPrayer,
            getObligatoryPrayerUri(),
          );
          scheduleAlarm(
            prayerTimeToMs(
              alarmSettings.mediumPrayerTime3 ?? 'sunset',
              daySunTimes,
            ),
            strings.bahaiMediumPrayerAlarmTitle,
            strings.bahaiMediumPrayerAlarmBody,
            strings.bahaiMediumPrayer,
            getObligatoryPrayerUri(),
          );
          break;
        case 'long':
          // Long: recited once in 24 hours — user picks the time
          scheduleAlarm(
            prayerTimeToMs(
              alarmSettings.longPrayerTime ?? 'sunrise',
              daySunTimes,
            ),
            strings.bahaiLongPrayerAlarmTitle,
            strings.bahaiLongPrayerAlarmBody,
            strings.bahaiLongPrayer,
            getObligatoryPrayerUri(),
          );
          break;
      }
    }

    setScheduledAlarms(newAlarms);

    return () => {
      for (const id of alarmIdsRef.current) {
        cancelFastAlarm(id);
      }
      alarmIdsRef.current = [];
      setScheduledAlarms([]);
    };
  }, [nativeAlarm, alarmSettings, sunTimes, location, strings]);

  // Default alarm settings
  const defaultAlarmSettings: BahaiFastAlarmSettings = {
    _id: '',
    version: 0,
    created: new Date(0),
    updated: new Date(0),
    userPrivateId: '',
    enabled: false,
    sunriseEnabled: true,
    sunsetEnabled: false,
    minutesBeforeSunrise: 30,
    minutesBeforeSunset: 15,
    dailyPrayerType: 'none',
    shortPrayerTime: 'noon',
    mediumPrayerTime1: 'sunrise',
    mediumPrayerTime2: 'noon',
    mediumPrayerTime3: 'sunset',
    longPrayerTime: 'sunrise',
  };

  // Save alarm settings helper
  const saveAlarmSettings = useCallback(
    (updated: BahaiFastAlarmSettings) => {
      setAlarmSettings(updated);
      void bahaiFastAlarmSettingsSet(socket, {
        enabled: updated.enabled,
        sunriseEnabled: updated.sunriseEnabled,
        sunsetEnabled: updated.sunsetEnabled,
        minutesBeforeSunrise: updated.minutesBeforeSunrise,
        minutesBeforeSunset: updated.minutesBeforeSunset,
        dailyPrayerType: updated.dailyPrayerType,
        shortPrayerTime: updated.shortPrayerTime,
        mediumPrayerTime1: updated.mediumPrayerTime1,
        mediumPrayerTime2: updated.mediumPrayerTime2,
        mediumPrayerTime3: updated.mediumPrayerTime3,
        longPrayerTime: updated.longPrayerTime,
      }).catch((error: unknown) => {
        alertShowError({ global, error });
      });
    },
    [socket, global.show],
  );

  // Alarm toggle handlers
  const handleAlarmToggle = useCallback(
    (field: keyof BahaiFastAlarmSettings, value: boolean) => {
      const current = alarmSettings ?? defaultAlarmSettings;
      const updated = { ...current, [field]: value };
      saveAlarmSettings(updated);

      // When enabling alarms, request notification permission automatically
      if (field === 'enabled' && value) {
        global
          .requestPermission('messaging')
          .then((result) => {
            if (result === 'denied') {
              alertShowMessage({
                global,
                stringKey: 'bahaiNotificationPermissionDenied',
              });
            }
          })
          .catch((error: unknown) => {
            alertShowError({ global, error });
          });
      }
    },
    [alarmSettings, saveAlarmSettings, global.requestPermission, global.show],
  );

  const handleMinutesChange = useCallback(
    (field: 'minutesBeforeSunrise' | 'minutesBeforeSunset', value: number) => {
      const current = alarmSettings ?? defaultAlarmSettings;
      const updated = { ...current, [field]: value };
      saveAlarmSettings(updated);
    },
    [alarmSettings, saveAlarmSettings],
  );

  // Location not available
  if (!isDefined(location) && !locationLoading) {
    return (
      <SimpleScrollView
        contentContainerStyle={{ paddingTop: scrollPadding.top }}
      >
        <Header stringKey="bahaiFast" buttons={settingsButtons} />
        <View
          style={{
            ...style.panelView,
            gap: 16,
            alignItems: 'center',
            paddingTop: 48,
          }}
        >
          <TextNormal stringKey="bahaiFastLocationNeeded" size="mediumNormal" />
          <ButtonNormal
            stringKey="bahaiFastEnableLocation"
            type="primary"
            onPress={() => {
              void requestLocation();
            }}
          />
        </View>
      </SimpleScrollView>
    );
  }

  if (loading || locationLoading) {
    return (
      <SimpleScrollView
        contentContainerStyle={{ paddingTop: scrollPadding.top }}
      >
        <Header stringKey="bahaiFast" buttons={settingsButtons} />
        <Loading color="var(--app-foreground)" />
      </SimpleScrollView>
    );
  }

  if (!isDefined(sunTimes)) {
    return (
      <SimpleScrollView
        contentContainerStyle={{ paddingTop: scrollPadding.top }}
      >
        <Header stringKey="bahaiFast" buttons={settingsButtons} />
      </SimpleScrollView>
    );
  }

  const today = new Date();
  const daysUntilFast = sunTimes.daysUntilFast;

  return (
    <SimpleScrollView>
      <Header stringKey="bahaiFast" buttons={settingsButtons} />
      <View style={{ ...style.panelView, gap: 16 }}>
        {/* Fast status banner */}
        {sunTimes.isFastDay && isDefined(sunTimes.fastDayNumber) ? (
          <TextNormal
            stringKey="bahaiFastDay"
            stringParams={[sunTimes.fastDayNumber]}
            size="largeBold"
            style={{ textAlign: 'center' }}
          />
        ) : today.getMonth() === 2 && today.getDate() === 21 ? (
          <TextNormal
            stringKey="bahaiFastCompleted"
            size="largeBold"
            style={{ textAlign: 'center' }}
          />
        ) : daysUntilFast > 0 ? (
          <TextNormal
            stringKey="bahaiFastDaysUntil"
            stringParams={[daysUntilFast]}
            size="mediumNormal"
            style={{ textAlign: 'center', opacity: 0.7 }}
          />
        ) : (
          <TextNormal
            stringKey="bahaiFastNotActive"
            size="mediumNormal"
            style={{ textAlign: 'center', opacity: 0.7 }}
          />
        )}

        {/* Sun arc visualization */}
        <SunArcVisualization
          sunrise={sunTimes.sunrise}
          sunset={sunTimes.sunset}
          now={now}
          isFastDay={sunTimes.isFastDay}
        />

        {/* Countdown */}
        <CountdownPanel
          sunrise={sunTimes.sunrise}
          sunset={sunTimes.sunset}
          now={now}
        />

        {/* Alarm settings — only shown on devices with native alarm support */}
        {nativeAlarm && (
          <SettingGroup
            stringKey="bahaiAlarms"
            items={[
              <SettingBooleanInput
                nameKey="bahaiAlarms"
                value={alarmSettings?.enabled ?? false}
                onValueChanged={(v) => {
                  handleAlarmToggle('enabled', v);
                }}
              />,
              ...(alarmSettings?.enabled
                ? [
                    <SettingBooleanInput
                      nameKey="bahaiSunriseAlarm"
                      value={alarmSettings?.sunriseEnabled ?? true}
                      onValueChanged={(v) => {
                        handleAlarmToggle('sunriseEnabled', v);
                      }}
                    />,
                    ...(alarmSettings?.sunriseEnabled
                      ? [
                          <SettingEnumInput
                            nameKey="bahaiMinutesBefore"
                            value={alarmSettings?.minutesBeforeSunrise ?? 30}
                            values={MINUTES_OPTIONS}
                            valueToString={minutesToString}
                            onValueChanged={(v) => {
                              handleMinutesChange('minutesBeforeSunrise', v);
                            }}
                          />,
                        ]
                      : []),
                    <SettingBooleanInput
                      nameKey="bahaiSunsetAlarm"
                      value={alarmSettings?.sunsetEnabled ?? false}
                      onValueChanged={(v) => {
                        handleAlarmToggle('sunsetEnabled', v);
                      }}
                    />,
                    ...(alarmSettings?.sunsetEnabled
                      ? [
                          <SettingEnumInput
                            nameKey="bahaiMinutesBefore"
                            value={alarmSettings?.minutesBeforeSunset ?? 15}
                            values={MINUTES_OPTIONS}
                            valueToString={minutesToString}
                            onValueChanged={(v) => {
                              handleMinutesChange('minutesBeforeSunset', v);
                            }}
                          />,
                        ]
                      : []),
                    <SettingEnumInput
                      nameKey="bahaiDailyPrayer"
                      value={alarmSettings?.dailyPrayerType ?? 'none'}
                      values={DAILY_PRAYER_OPTIONS}
                      valueToString={dailyPrayerToString}
                      onValueChanged={(v) => {
                        const current = alarmSettings ?? defaultAlarmSettings;
                        saveAlarmSettings({ ...current, dailyPrayerType: v });
                      }}
                    />,
                    ...(alarmSettings?.dailyPrayerType === 'short'
                      ? [
                          <SettingEnumInput
                            nameKey="bahaiShortPrayerTime"
                            value={getPresetForValue(
                              alarmSettings?.shortPrayerTime ?? 'noon',
                            )}
                            values={PRAYER_TIME_PRESETS}
                            valueToString={prayerTimePresetToString}
                            onValueChanged={(v) => {
                              const current =
                                alarmSettings ?? defaultAlarmSettings;
                              saveAlarmSettings({
                                ...current,
                                shortPrayerTime: v === 'custom' ? '12:00' : v,
                              });
                            }}
                          />,
                          ...(!isPrayerTimePreset(
                            alarmSettings?.shortPrayerTime ?? 'noon',
                          )
                            ? [
                                <PrayerTimeInput
                                  value={
                                    alarmSettings?.shortPrayerTime ?? '12:00'
                                  }
                                  onChange={(v) => {
                                    const current =
                                      alarmSettings ?? defaultAlarmSettings;
                                    saveAlarmSettings({
                                      ...current,
                                      shortPrayerTime: v,
                                    });
                                  }}
                                />,
                              ]
                            : []),
                        ]
                      : []),
                    ...(alarmSettings?.dailyPrayerType === 'medium'
                      ? [
                          <SettingEnumInput
                            nameKey="bahaiMediumPrayerMorning"
                            value={getPresetForValue(
                              alarmSettings?.mediumPrayerTime1 ?? 'sunrise',
                            )}
                            values={PRAYER_TIME_PRESETS}
                            valueToString={prayerTimePresetToString}
                            onValueChanged={(v) => {
                              const current =
                                alarmSettings ?? defaultAlarmSettings;
                              saveAlarmSettings({
                                ...current,
                                mediumPrayerTime1: v === 'custom' ? '06:00' : v,
                              });
                            }}
                          />,
                          ...(!isPrayerTimePreset(
                            alarmSettings?.mediumPrayerTime1 ?? 'sunrise',
                          )
                            ? [
                                <PrayerTimeInput
                                  value={
                                    alarmSettings?.mediumPrayerTime1 ?? '06:00'
                                  }
                                  onChange={(v) => {
                                    const current =
                                      alarmSettings ?? defaultAlarmSettings;
                                    saveAlarmSettings({
                                      ...current,
                                      mediumPrayerTime1: v,
                                    });
                                  }}
                                />,
                              ]
                            : []),
                          <SettingEnumInput
                            nameKey="bahaiMediumPrayerMidday"
                            value={getPresetForValue(
                              alarmSettings?.mediumPrayerTime2 ?? 'noon',
                            )}
                            values={PRAYER_TIME_PRESETS}
                            valueToString={prayerTimePresetToString}
                            onValueChanged={(v) => {
                              const current =
                                alarmSettings ?? defaultAlarmSettings;
                              saveAlarmSettings({
                                ...current,
                                mediumPrayerTime2: v === 'custom' ? '12:00' : v,
                              });
                            }}
                          />,
                          ...(!isPrayerTimePreset(
                            alarmSettings?.mediumPrayerTime2 ?? 'noon',
                          )
                            ? [
                                <PrayerTimeInput
                                  value={
                                    alarmSettings?.mediumPrayerTime2 ?? '12:00'
                                  }
                                  onChange={(v) => {
                                    const current =
                                      alarmSettings ?? defaultAlarmSettings;
                                    saveAlarmSettings({
                                      ...current,
                                      mediumPrayerTime2: v,
                                    });
                                  }}
                                />,
                              ]
                            : []),
                          <SettingEnumInput
                            nameKey="bahaiMediumPrayerEvening"
                            value={getPresetForValue(
                              alarmSettings?.mediumPrayerTime3 ?? 'sunset',
                            )}
                            values={PRAYER_TIME_PRESETS}
                            valueToString={prayerTimePresetToString}
                            onValueChanged={(v) => {
                              const current =
                                alarmSettings ?? defaultAlarmSettings;
                              saveAlarmSettings({
                                ...current,
                                mediumPrayerTime3: v === 'custom' ? '18:00' : v,
                              });
                            }}
                          />,
                          ...(!isPrayerTimePreset(
                            alarmSettings?.mediumPrayerTime3 ?? 'sunset',
                          )
                            ? [
                                <PrayerTimeInput
                                  value={
                                    alarmSettings?.mediumPrayerTime3 ?? '18:00'
                                  }
                                  onChange={(v) => {
                                    const current =
                                      alarmSettings ?? defaultAlarmSettings;
                                    saveAlarmSettings({
                                      ...current,
                                      mediumPrayerTime3: v,
                                    });
                                  }}
                                />,
                              ]
                            : []),
                        ]
                      : []),
                    ...(alarmSettings?.dailyPrayerType === 'long'
                      ? [
                          <SettingEnumInput
                            nameKey="bahaiLongPrayerTime"
                            value={getPresetForValue(
                              alarmSettings?.longPrayerTime ?? 'sunrise',
                            )}
                            values={PRAYER_TIME_PRESETS}
                            valueToString={prayerTimePresetToString}
                            onValueChanged={(v) => {
                              const current =
                                alarmSettings ?? defaultAlarmSettings;
                              saveAlarmSettings({
                                ...current,
                                longPrayerTime: v === 'custom' ? '06:00' : v,
                              });
                            }}
                          />,
                          ...(!isPrayerTimePreset(
                            alarmSettings?.longPrayerTime ?? 'sunrise',
                          )
                            ? [
                                <PrayerTimeInput
                                  value={
                                    alarmSettings?.longPrayerTime ?? '06:00'
                                  }
                                  onChange={(v) => {
                                    const current =
                                      alarmSettings ?? defaultAlarmSettings;
                                    saveAlarmSettings({
                                      ...current,
                                      longPrayerTime: v,
                                    });
                                  }}
                                />,
                              ]
                            : []),
                        ]
                      : []),
                  ]
                : []),
            ]}
          />
        )}

        {/* Notification warning when alarms enabled but push not approved */}
        {nativeAlarm &&
          alarmSettings?.enabled &&
          permissions.messaging !== 'approved' && (
            <View
              style={{
                backgroundColor: 'var(--app-error)',
                borderRadius: 12,
                paddingTop: 16,
                paddingBottom: 16,
                paddingLeft: 16,
                paddingRight: 16,
                gap: 12,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  gap: 12,
                  alignItems: 'center',
                }}
              >
                <IconNormal
                  icon={notificationIcon}
                  style={{ width: 24, height: 24, flexShrink: 0 }}
                  color="var(--app-on-primary)"
                />
                <TextNormal
                  stringKey="bahaiNotificationsWarning"
                  size="smallNormal"
                  color="var(--app-on-primary)"
                />
              </View>
              <ButtonNormal
                stringKey="bahaiEnableNotifications"
                type="primary"
                onPress={() => {
                  void global.requestPermission('messaging');
                }}
              />
            </View>
          )}

        {/* Next alarm time display */}
        {isDefined(alarmSettings) &&
          alarmSettings.enabled &&
          isDefined(sunTimes) && (
            <NextAlarmDisplay
              alarmSettings={alarmSettings}
              sunTimes={sunTimes}
              now={now}
              strings={strings}
            />
          )}

        {/* Debug: alarm status panel */}
        {isDebugOrAdmin(userPrivate) && (
          <View
            style={{
              borderRadius: 12,
              borderWidth: 1,
              borderStyle: 'dashed',
              borderColor: 'var(--app-foreground-30)',
              paddingTop: 12,
              paddingBottom: 12,
              paddingLeft: 12,
              paddingRight: 12,
              gap: 8,
            }}
          >
            <TextNormal
              text="Debug: Alarm Status"
              disableLocalization
              size="smallBold"
              style={{ opacity: 0.5 }}
            />
            <TextNormal
              text={`AlarmKit: ${hasAlarmKit() ? 'yes' : 'no'} | Android: ${
                hasAndroidAlarm() ? 'yes' : 'no'
              } | Native: ${hasNativeAlarm() ? 'yes' : 'no'}`}
              disableLocalization
              size="smallMono"
              style={{ opacity: 0.6 }}
            />
            <TextNormal
              text={`Push: ${permissions.messaging} | Alarms enabled: ${
                alarmSettings?.enabled ?? false
              }`}
              disableLocalization
              size="smallMono"
              style={{ opacity: 0.6 }}
            />
            {scheduledAlarms.length > 0 ? (
              <>
                <TextNormal
                  text={`Scheduled alarms (${scheduledAlarms.length}):`}
                  disableLocalization
                  size="smallBold"
                  style={{ opacity: 0.7 }}
                />
                {scheduledAlarms.map((alarm) => {
                  const timeStr = new Date(alarm.timeMs).toLocaleTimeString(
                    [],
                    {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    },
                  );
                  const isPast = alarm.timeMs <= now;
                  const countdown = isPast
                    ? 'passed'
                    : formatCountdown(alarm.timeMs - now);
                  return (
                    <TextNormal
                      key={alarm.id}
                      text={`  ${
                        alarm.label
                      }: ${timeStr} (${countdown}) [${alarm.id.slice(0, 8)}]`}
                      disableLocalization
                      size="smallMono"
                      style={{ opacity: isPast ? 0.3 : 0.6 }}
                    />
                  );
                })}
              </>
            ) : (
              <TextNormal
                text="No scheduled alarms"
                disableLocalization
                size="smallMono"
                style={{ opacity: 0.4 }}
              />
            )}
            <ButtonNormal
              stringKey="bahaiTestAlarm"
              type="debug"
              onPress={() => {
                global
                  .requestPermission('messaging')
                  .then((result) => {
                    if (result === 'denied') {
                      alertShowMessage({
                        global,
                        stringKey: 'bahaiNotificationPermissionDenied',
                      });
                      return;
                    }
                    const alarmTimeMs = Date.now() + 1 * 60 * 1000;
                    if (hasNativeAlarm()) {
                      const id = scheduleFastAlarm({
                        alarmTimeMs,
                        title: strings.bahaiSunriseAlarmTitle,
                        body: strings.bahaiSunriseAlarmBody,
                      });
                      setScheduledAlarms((prev) => [
                        ...prev,
                        { id, timeMs: alarmTimeMs, label: 'Test (native)' },
                      ]);
                      console.log('[BahaiFast] Test alarm scheduled (native)', {
                        id,
                        alarmTimeMs,
                      });
                    } else {
                      void debugScheduledNotification(socket, {
                        title: strings.bahaiSunriseAlarmTitle,
                        body: strings.bahaiSunriseAlarmBody,
                        send: alarmTimeMs,
                      })
                        .then(() => {
                          setScheduledAlarms((prev) => [
                            ...prev,
                            {
                              id: `push-${Date.now()}`,
                              timeMs: alarmTimeMs,
                              label: 'Test (push)',
                            },
                          ]);
                          console.log(
                            '[BahaiFast] Test alarm scheduled (push)',
                            { alarmTimeMs },
                          );
                        })
                        .catch((error: unknown) => {
                          alertShowError({ global, error });
                        });
                    }
                  })
                  .catch((error: unknown) => {
                    alertShowError({ global, error });
                  });
              }}
            />
          </View>
        )}
      </View>
    </SimpleScrollView>
  );
}
