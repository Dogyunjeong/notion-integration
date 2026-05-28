import type { BetaAnalyticsDataClient } from '@google-analytics/data';
import type { Client } from '@notionhq/client';
import { fetchActiveUsersByDate } from '../google-analytics/fetch-active-users-report';
import { upsertMetricsRows } from '../notion/upsert-metrics-rows';
import { findControlPanelPageId, writeSyncOutcome } from '../notion/control-panel';
import { debugLog } from '../config/debug-log';

export interface SyncDependencies {
  readonly analyticsDataClient: BetaAnalyticsDataClient;
  readonly notion: Client;
  readonly ga4PropertyId: string;
  readonly metricsDataSourceId: string;
  readonly controlDataSourceId: string;
  readonly syncLookbackDays: number;
}

export interface SyncResult {
  readonly syncedDayCount: number;
  readonly createdCount: number;
  readonly updatedCount: number;
  readonly unchangedCount: number;
}

export class SyncAlreadyRunningError extends Error {
  constructor() {
    super('A sync is already in progress; this trigger was skipped.');
    this.name = 'SyncAlreadyRunningError';
  }
}

const toErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
};

const recordOutcomeOnControlPanel = async (
  deps: SyncDependencies,
  statusText: string,
  syncedAt: string,
): Promise<void> => {
  const controlPageId = await findControlPanelPageId(deps.notion, deps.controlDataSourceId);

  if (controlPageId === undefined) {
    return;
  }

  await writeSyncOutcome(deps.notion, controlPageId, { statusText, syncedAt });
};

// In-memory guard: cron and the webhook share this module, so overlapping
// triggers (scheduled tick + manual toggle) cannot run a double sync.
let isSyncing = false;

export const syncAnalyticsToNotion = async (deps: SyncDependencies): Promise<SyncResult> => {
  if (isSyncing) {
    throw new SyncAlreadyRunningError();
  }

  isSyncing = true;

  try {
    debugLog('sync starting', {
      ga4PropertyId: deps.ga4PropertyId,
      syncLookbackDays: deps.syncLookbackDays,
      metricsDataSourceId: deps.metricsDataSourceId,
      controlDataSourceId: deps.controlDataSourceId,
    });

    const metricsRows = await fetchActiveUsersByDate(
      deps.analyticsDataClient,
      deps.ga4PropertyId,
      deps.syncLookbackDays,
    );
    const upsertSummary = await upsertMetricsRows(deps.notion, deps.metricsDataSourceId, metricsRows);

    debugLog('upsert complete', { ...upsertSummary });

    // One timestamp for both the structured "Last synced at" and the status text.
    await recordOutcomeOnControlPanel(deps, `OK — synced ${metricsRows.length} day(s)`, new Date().toISOString());

    return {
      syncedDayCount: metricsRows.length,
      createdCount: upsertSummary.createdCount,
      updatedCount: upsertSummary.updatedCount,
      unchangedCount: upsertSummary.unchangedCount,
    };
  } catch (error) {
    // Surface the failure in Notion, but never let that write mask the real error.
    await recordOutcomeOnControlPanel(deps, `Error — ${toErrorMessage(error)}`, new Date().toISOString()).catch(
      () => undefined,
    );

    throw error;
  } finally {
    isSyncing = false;
  }
};

// Shared wrapper for the fire-and-forget callers (startup, cron, webhook): logs
// the outcome and swallows the "already running" race so triggers never crash.
export const runSyncSafely = async (deps: SyncDependencies, label: string): Promise<void> => {
  try {
    const result = await syncAnalyticsToNotion(deps);

    console.log(
      `[${label}] sync complete: ${result.syncedDayCount} day(s) — ${result.createdCount} new, ${result.updatedCount} updated, ${result.unchangedCount} unchanged`,
    );
  } catch (error) {
    if (error instanceof SyncAlreadyRunningError) {
      console.log(`[${label}] sync already running; skipped.`);
      return;
    }

    console.error(`[${label}] sync failed:`, error);
  }
};
