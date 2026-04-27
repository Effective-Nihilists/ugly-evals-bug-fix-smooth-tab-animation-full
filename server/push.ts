/**
 * Server-side push notification helper for projects deployed on ugly.bot.
 *
 * Sends push notifications through the platform API. The platform manages
 * all Firebase credentials — projects just call sendPush() with a target
 * user and message content.
 *
 * Requires UGLY_BOT_TOKEN in .env (set by `npx ugly-app login`).
 *
 * Usage:
 *   import { sendPush } from './push';
 *
 *   await sendPush({
 *     targetUserId: 'user-id',
 *     title: 'New message',
 *     body: 'You have a new message!',
 *     path: 'chat',
 *     query: { id: '123' },
 *   });
 */

interface PushInput {
  targetUserId: string;
  title: string;
  body: string;
  /** Page path to open on click (e.g. "chat") */
  path: string;
  /** Query parameters for the page (e.g. { id: "123" }) */
  query?: Record<string, string>;
  /** Optional notification image URL */
  imageUrl?: string;
}

/**
 * Send a push notification to a user via the ugly.bot platform.
 * Returns { sent: true } if the notification was delivered to at least one device.
 */
export async function sendPush(
  input: PushInput,
): Promise<{ sent: boolean }> {
  const token = process.env.UGLY_BOT_TOKEN;
  if (!token) {
    console.error(
      '[Push] UGLY_BOT_TOKEN not set — run "npx ugly-app login" first',
    );
    return { sent: false };
  }

  const res = await fetch('https://ugly.bot/request', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      op: 'projectPush',
      input: {
        targetUserId: input.targetUserId,
        title: input.title,
        body: input.body,
        path: input.path,
        query: input.query,
        imageUrl: input.imageUrl,
      },
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    console.error(`[Push] Failed to send: ${res.status} ${body}`);
    return { sent: false };
  }

  const data = (await res.json()) as { sent?: boolean };
  return { sent: !!data.sent };
}
