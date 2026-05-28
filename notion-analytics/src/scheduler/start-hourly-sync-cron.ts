import { schedule } from 'node-cron';
import type { ScheduledTask } from 'node-cron';
import { runSyncSafely, type SyncDependencies } from '../sync/sync-analytics-to-notion';

// GA4 has no outbound webhooks, so freshness comes from polling on a schedule.
const HOURLY_CRON_EXPRESSION = '0 * * * *';

// Runs one sync immediately (so the dashboard has fresh data the moment the
// service boots — no waiting up to an hour for the first tick), then keeps it
// fresh on the hourly schedule. "Run now, then every hour" lives in one place.
export const startHourlySyncCron = (deps: SyncDependencies): ScheduledTask => {
  void runSyncSafely(deps, 'startup');

  return schedule(HOURLY_CRON_EXPRESSION, async () => {
    await runSyncSafely(deps, 'cron');
  });
};
