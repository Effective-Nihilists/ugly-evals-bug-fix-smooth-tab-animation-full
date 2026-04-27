// @ts-nocheck
/* eslint-disable */
/**
 * Bahai Seed Community
 *
 * Creates the default Seattle Baha'i community and makes a user (by email) the admin.
 * Idempotent: checks if community with same name exists before creating.
 *
 * Lifted from monolith admin/bahaiSeedCommunity.ts.
 */

import { getDoc, getDocs, setDoc } from 'ugly-app';

// --- Stubs for monolith imports ---
const runWithContext = async (_ctx: unknown, fn: () => Promise<unknown>) => fn();
const communityCreate = (() => { throw new Error('communityCreate not available in standalone mode'); }) as any;
type Community = Record<string, unknown>;
const isDefined = <T>(v: T | null | undefined): v is T => v != null;
type EmailData = Record<string, unknown>;

const SEATTLE_COMMUNITY = {
  name: "Seattle Baha'is",
  type: 'bahai',
  description: "The Baha'i community of Seattle, Washington",
  access: 'public' as const,
  parentId: undefined,
  region: { lat: 47.6062, lng: -122.3321, radiusKm: 30 },
  timezone: 'America/Los_Angeles',
};

const ADMIN_EMAIL = 'justin.mann@gmail.com';

export async function bahaiSeedCommunity(): Promise<void> {
  await runWithContext(
    { userId: null, sessionId: 'admin', disableTracking: true },
    async () => {
      console.log('[BahaiSeed] Starting community seed...');

      // 1. Look up admin user by email
      const emailData = await getDoc<EmailData>({
        collection: 'email',
        id: ADMIN_EMAIL.trim().toLowerCase(),
      });

      if (!isDefined(emailData)) {
        console.error(
          `[BahaiSeed] No user found with email: ${ADMIN_EMAIL}. Register first.`,
        );
        return;
      }

      const adminUserId = emailData.userId;
      console.log(
        `[BahaiSeed] Found admin user: ${adminUserId} (${ADMIN_EMAIL})`,
      );

      // 2. Check if community already exists
      const existing = await getDocs<Community>({
        collection: 'community',
        where: [
          { fieldPath: 'name', opStr: '==', value: SEATTLE_COMMUNITY.name },
        ],
      });

      if (existing.length > 0) {
        console.log(
          `[BahaiSeed] Community "${
            SEATTLE_COMMUNITY.name
          }" already exists (id: ${existing[0]!.id}). Skipping.`,
        );
        return;
      }

      // 3. Create the community (creator becomes admin automatically)
      const { communityId } = await communityCreate(
        SEATTLE_COMMUNITY,
        adminUserId,
      );

      console.log(
        `[BahaiSeed] Created community "${SEATTLE_COMMUNITY.name}" with id: ${communityId}`,
      );
      console.log(`[BahaiSeed] Admin: ${ADMIN_EMAIL} (${adminUserId})`);
      console.log('[BahaiSeed] Done!');
    },
  );
}

/**
 * Creates the fixed-ID 'bahai' community used as the owner of all Baha'i texts.
 * This is a system community (not a local group), idempotent via setDoc.
 */
export async function bahaiSeedDefaultCommunity(): Promise<void> {
  await runWithContext(
    { userId: null, sessionId: 'admin', disableTracking: true },
    async () => {
      console.log('[BahaiSeed] Creating default bahai texts community...');

      const existing = await getDoc<Community>({
        collection: 'community',
        id: 'bahai',
      });

      if (isDefined(existing)) {
        console.log(
          '[BahaiSeed] Default bahai community already exists. Skipping.',
        );
        return;
      }

      const now = Date.now();
      await setDoc<Community>({
        collection: 'community',
        obj: {
          id: 'bahai',
          version: 1,
          created: now,
          updated: now,
          name: "Baha'i Texts",
          type: 'bahai',
          description: "Official Baha'i sacred texts and writings",
          access: 'public',
          parentId: null,
          creatorId: 'system',
          memberCount: 0,
          timezone: 'UTC',
          conversationId: '',
        },
      });

      console.log("[BahaiSeed] Created default 'bahai' community (id: bahai)");
      console.log('[BahaiSeed] Done!');
    },
  );
}
