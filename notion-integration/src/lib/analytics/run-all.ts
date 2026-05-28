/**
 * Fan-out runner: sync every user that has an analytics config. Used by the
 * /api/analytics/cron route (and any external scheduler hitting it). Per-user
 * errors are swallowed (logged) so one bad tenant can't abort the whole run;
 * users are synced sequentially to keep total Notion/GA request pressure bounded.
 *
 * This lives apart from cron-scheduler.ts on purpose: it imports the GA SDK
 * (via ./sync), which must NOT be pulled into the instrumentation bundle.
 */
import type { ObjectId } from 'mongodb';

import { analyticsConfigCollection } from '@/lib/db/collections';

import { syncAnalyticsForUser } from './sync';
import { SyncAlreadyRunningError } from './syncLock';

const collectUserIdsWithConfig = async (): Promise<ObjectId[]> => {
  const analyticsConfigs = await analyticsConfigCollection();
  const configs = await analyticsConfigs.find({}, { projection: { userId: 1 } }).toArray();
  return configs.map((config) => config.userId);
};

const syncOneUserSafely = async (userId: ObjectId): Promise<void> => {
  try {
    const result = await syncAnalyticsForUser(userId, 'cron');
    console.log(
      `[cron] sync complete for ${userId.toHexString()}: ${result.syncedDayCount} day(s) — ` +
        `${result.createdCount} new, ${result.updatedCount} updated, ${result.unchangedCount} unchanged`,
    );
  } catch (error) {
    if (error instanceof SyncAlreadyRunningError) {
      console.log(`[cron] sync already running for ${userId.toHexString()}; skipped.`);
      return;
    }
    console.error(`[cron] sync failed for ${userId.toHexString()}:`, error);
  }
};

export const runSyncForAllUsers = async (): Promise<void> => {
  const userIds = await collectUserIdsWithConfig();

  await userIds.reduce<Promise<void>>(async (previous, userId) => {
    await previous;
    await syncOneUserSafely(userId);
  }, Promise.resolve());
};
