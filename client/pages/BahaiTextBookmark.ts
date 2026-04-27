import type { AppSocket } from 'ugly-app/client';
import type {
  BahaiTextBookmark,
  BahaiTextBookmarkCreateInput,
  BahaiTextBookmarkDeleteInput,
} from '../../shared/bahai/BahaiText';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Socket = AppSocket<any>;

export function bahaiTextBookmarkCreate(
  socket: Socket,
  input: BahaiTextBookmarkCreateInput,
): Promise<BahaiTextBookmark> {
  return socket.request('bahaiTextBookmarkCreate' as never, input as never) as unknown as Promise<BahaiTextBookmark>;
}

export function bahaiTextBookmarkDelete(
  socket: Socket,
  input: BahaiTextBookmarkDeleteInput,
): Promise<Record<string, never>> {
  return socket.request('bahaiTextBookmarkDelete' as never, input as never) as unknown as Promise<Record<string, never>>;
}

export async function bahaiTextBookmarkList(
  socket: Socket,
): Promise<BahaiTextBookmark[]> {
  const result = await (socket.request('bahaiTextBookmarkList' as never, {} as never) as unknown as Promise<{ bookmarks: BahaiTextBookmark[] }>);
  return result?.bookmarks ?? [];
}
