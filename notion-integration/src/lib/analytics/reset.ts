/** Clears all per-user analytics data on a full disconnect/reset. */
import type { ObjectId } from 'mongodb';

import {
  analyticsConfigCollection,
  analyticsSyncLocksCollection,
  analyticsSyncRunsCollection,
  googleConnectionsCollection,
} from '@/lib/db/collections';

export async function clearAnalyticsData(userId: ObjectId): Promise<void> {
  const google = await googleConnectionsCollection();
  await google.deleteMany({ userId });

  const config = await analyticsConfigCollection();
  await config.deleteMany({ userId });

  const runs = await analyticsSyncRunsCollection();
  await runs.deleteMany({ userId });

  const locks = await analyticsSyncLocksCollection();
  await locks.deleteOne({ _id: userId.toHexString() });
}
