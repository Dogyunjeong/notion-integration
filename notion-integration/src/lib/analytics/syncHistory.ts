/**
 * Records and reads the per-user analytics sync run history (the control-panel
 * activity log shown in the dashboard).
 */
import type { ObjectId } from 'mongodb';

import { analyticsSyncRunsCollection } from '@/lib/db/collections';
import type { SyncStatus, SyncTrigger } from '@/models/types';

export interface RecordSyncRunInput {
  userId: ObjectId;
  status: SyncStatus;
  trigger: SyncTrigger;
  syncedDayCount?: number;
  createdCount?: number;
  updatedCount?: number;
  unchangedCount?: number;
  error?: string;
}

export async function recordSyncRun(input: RecordSyncRunInput): Promise<void> {
  const runs = await analyticsSyncRunsCollection();
  await runs.insertOne({ ...input, completedAt: new Date() });
}

export interface SyncRunView {
  status: SyncStatus;
  trigger: SyncTrigger;
  syncedDayCount: number | null;
  createdCount: number | null;
  updatedCount: number | null;
  unchangedCount: number | null;
  error: string | null;
  completedAt: string;
}

export async function listSyncRuns(userId: ObjectId, limit = 25): Promise<SyncRunView[]> {
  const runs = await analyticsSyncRunsCollection();
  const docs = await runs.find({ userId }).sort({ completedAt: -1 }).limit(limit).toArray();

  return docs.map((doc) => ({
    status: doc.status,
    trigger: doc.trigger,
    syncedDayCount: doc.syncedDayCount ?? null,
    createdCount: doc.createdCount ?? null,
    updatedCount: doc.updatedCount ?? null,
    unchangedCount: doc.unchangedCount ?? null,
    error: doc.error ?? null,
    completedAt: doc.completedAt.toISOString(),
  }));
}
