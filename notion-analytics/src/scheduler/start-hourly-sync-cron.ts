import { schedule } from 'node-cron';
import type { ScheduledTask } from 'node-cron';
import { runSyncSafely, type SyncDependencies } from '../sync/sync-analytics-to-notion';

// GA4 has no outbound webhooks, so freshness comes from polling on a schedule.
const HOURLY_CRON_EXPRESSION = '0 * * * *';

export const startHourlySyncCron = (deps: SyncDependencies): ScheduledTask => {
  return schedule(HOURLY_CRON_EXPRESSION, async () => {
    await runSyncSafely(deps, 'cron');
  });
};
