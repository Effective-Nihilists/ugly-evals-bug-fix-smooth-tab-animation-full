import type { AppSocket } from 'ugly-app/client';
import type {
  BahaiFastAlarmSettings,
  BahaiFastAlarmSettingsInput,
  BahaiFastSunTimesInput,
  BahaiFastSunTimesOutput,
} from '../../shared/bahai/BahaiFast';
import type { BahaiResetOutput } from '../../shared/bahai/BahaiText';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Socket = AppSocket<any>;

export function bahaiFastAlarmSettingsGet(
  socket: Socket,
): Promise<{ settings: BahaiFastAlarmSettings | null }> {
  return socket.request('bahaiFastAlarmSettingsGet' as never, {} as never) as unknown as Promise<{ settings: BahaiFastAlarmSettings | null }>;
}

export function bahaiFastAlarmSettingsSet(
  socket: Socket,
  input: BahaiFastAlarmSettingsInput,
): Promise<BahaiFastAlarmSettings> {
  return socket.request('bahaiFastAlarmSettingsSet' as never, input as never) as unknown as Promise<BahaiFastAlarmSettings>;
}

export function bahaiFastSunTimes(
  socket: Socket,
  input: BahaiFastSunTimesInput,
): Promise<BahaiFastSunTimesOutput> {
  return socket.request('bahaiFastSunTimes' as never, input as never) as unknown as Promise<BahaiFastSunTimesOutput>;
}

export function bahaiReset(socket: Socket): Promise<BahaiResetOutput> {
  return socket.request('bahaiReset' as never, {} as never) as unknown as Promise<BahaiResetOutput>;
}
