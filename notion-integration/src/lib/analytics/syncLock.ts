/**
 * Per-user sync mutex backed by MongoDB. Replaces the original single-tenant
 * in-process `isSyncing` flag: cron, manual trigger, and the webhook can overlap
 * across users and even across processes, so the lock must live in the database.
 * The lock is keyed by the user id hex string and self-expires via a TTL index
 * (set up in ensureIndexes) so a crashed process can never wedge a user forever.
 */
import type { ObjectId } from 'mongodb';

import { analyticsSyncLocksCollection } from '@/lib/db/collections';

const LOCK_TTL_MS = 10 * 60 * 1000;

export class SyncAlreadyRunningError extends Error {
  constructor() {
    super('A sync is already in progress for this user; this trigger was skipped.');
    this.name = 'SyncAlreadyRunningError';
  }
}

// Atomic compare-and-set: the upsert succeeds only when there is no document or
// the existing one has already expired. A live lock makes the filter miss, and
// the unique _id makes the upsert throw a duplicate-key error — both mean
// "someone else holds it", which we surface as SyncAlreadyRunningError.
export const acquireSyncLock = async (userId: ObjectId): Promise<void> => {
  const locks = await analyticsSyncLocksCollection();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + LOCK_TTL_MS);
  const userIdHex = userId.toHexString();

  try {
    const result = await locks.updateOne(
      { _id: userIdHex, expiresAt: { $lt: now } },
      { $set: { lockedAt: now, expiresAt } },
      { upsert: true },
    );

    if (result.upsertedCount === 0 && result.modifiedCount === 0) {
      throw new SyncAlreadyRunningError();
    }
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new SyncAlreadyRunningError();
    }

    throw error;
  }
};

export const releaseSyncLock = async (userId: ObjectId): Promise<void> => {
  const locks = await analyticsSyncLocksCollection();
  await locks.deleteOne({ _id: userId.toHexString() });
};

const isDuplicateKeyError = (error: unknown): boolean => {
  return typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;
};
