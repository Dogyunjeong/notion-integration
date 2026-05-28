/**
 * Multi-tenant port of the original sync-analytics-to-notion flow. Everything the
 * single-tenant service read from env (Notion token, GA refresh token, GA4
 * property id, data-source ids, lookback) is now loaded per user from MongoDB,
 * and the in-process `isSyncing` guard is now a per-user Mongo lock.
 */
import type { BetaAnalyticsDataClient } from '@google-analytics/data';
import type { Client } from '@notionhq/client';
import type { ObjectId } from 'mongodb';

import { decryptSecret } from '@/lib/crypto/secretBox';
import {
  analyticsConfigCollection,
  googleConnectionsCollection,
  notionConnectionsCollection,
} from '@/lib/db/collections';
import { createNotionSdkClient } from '@/lib/notion/sdkClient';

import { createAnalyticsDataClient } from './analyticsDataClient';
import { findControlPanelPageId, writeSyncOutcome } from './control-panel';
import { debugLog } from './debug-log';
import { fetchActiveUsersByDate } from './fetch-active-users-report';
import { acquireSyncLock, releaseSyncLock } from './syncLock';
import { upsertMetricsRows } from './upsert-metrics-rows';

export interface SyncResult {
  readonly syncedDayCount: number;
  readonly createdCount: number;
  readonly updatedCount: number;
  readonly unchangedCount: number;
}

// The per-user dependencies the sync needs at call time. Mirrors the original
// SyncDependencies, but every field is resolved from Mongo rather than env.
interface SyncDependencies {
  readonly analyticsDataClient: BetaAnalyticsDataClient;
  readonly notion: Client;
  readonly ga4PropertyId: string;
  readonly metricsDataSourceId: string;
  readonly controlDataSourceId: string;
  readonly syncLookbackDays: number;
}

const toErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
};

// Loads and validates everything the sync needs for one user. Each missing piece
// throws a clear, actionable error so the route/cron can report exactly which
// connect/setup step the user still has to complete.
const buildSyncDependencies = async (userId: ObjectId): Promise<SyncDependencies> => {
  const notionConnections = await notionConnectionsCollection();
  const notionConnection = await notionConnections.findOne({ userId, product: 'analytics' });

  if (notionConnection === null) {
    throw new Error('Notion is not connected for analytics. Connect Notion first.');
  }

  const googleConnections = await googleConnectionsCollection();
  const googleConnection = await googleConnections.findOne({ userId });

  if (googleConnection === null) {
    throw new Error('Google Analytics is not connected. Submit a service account first.');
  }

  if (!googleConnection.ga4PropertyId) {
    throw new Error('No GA4 property set. Enter a GA4 property id before syncing.');
  }

  const analyticsConfigs = await analyticsConfigCollection();
  const analyticsConfig = await analyticsConfigs.findOne({ userId });

  if (analyticsConfig === null) {
    throw new Error('Notion databases are not set up yet. Run "Set up databases" first.');
  }

  return {
    analyticsDataClient: createAnalyticsDataClient(decryptSecret(googleConnection.serviceAccountJson)),
    notion: createNotionSdkClient(decryptSecret(notionConnection.accessToken)),
    ga4PropertyId: googleConnection.ga4PropertyId,
    metricsDataSourceId: analyticsConfig.metricsDataSourceId,
    controlDataSourceId: analyticsConfig.controlDataSourceId,
    syncLookbackDays: analyticsConfig.syncLookbackDays,
  };
};

// Best-effort: surface the outcome on the Notion control panel, but never let
// that write mask the real result/error of the sync itself.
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

const persistSyncStatus = async (
  userId: ObjectId,
  status: string,
  syncedAt: Date,
): Promise<void> => {
  const analyticsConfigs = await analyticsConfigCollection();
  await analyticsConfigs.updateOne(
    { userId },
    { $set: { lastSyncedAt: syncedAt, lastSyncStatus: status, updatedAt: new Date() } },
  );
};

const runSync = async (userId: ObjectId, deps: SyncDependencies): Promise<SyncResult> => {
  debugLog('sync starting', {
    userId: userId.toHexString(),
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

  const syncedAt = new Date();
  const statusText = `OK — synced ${metricsRows.length} day(s)`;

  // One timestamp for both the Notion control panel and the Mongo config row.
  await recordOutcomeOnControlPanel(deps, statusText, syncedAt.toISOString());
  await persistSyncStatus(userId, statusText, syncedAt);

  return {
    syncedDayCount: metricsRows.length,
    createdCount: upsertSummary.createdCount,
    updatedCount: upsertSummary.updatedCount,
    unchangedCount: upsertSummary.unchangedCount,
  };
};

// The single entry point for every trigger (manual, cron, webhook). Acquires the
// per-user Mongo lock, runs the sync, and always releases the lock — so an error
// (or the "already running" race) can never wedge a user.
export const syncAnalyticsForUser = async (userId: ObjectId): Promise<SyncResult> => {
  const deps = await buildSyncDependencies(userId);

  await acquireSyncLock(userId);

  try {
    return await runSync(userId, deps);
  } catch (error) {
    const failedAt = new Date();
    const statusText = `Error — ${toErrorMessage(error)}`;

    await recordOutcomeOnControlPanel(deps, statusText, failedAt.toISOString()).catch(() => undefined);
    await persistSyncStatus(userId, statusText, failedAt).catch(() => undefined);

    throw error;
  } finally {
    await releaseSyncLock(userId);
  }
};
