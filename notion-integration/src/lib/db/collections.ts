import type { Collection } from 'mongodb';

import { getDb } from '@/lib/db/mongo';
import type {
  AnalyticsConfigDoc,
  AnalyticsSyncLockDoc,
  AnalyticsSyncRunDoc,
  EmojiCommandClaimDoc,
  EmojiGenerationDoc,
  GoogleConnectionDoc,
  NotionConnectionDoc,
  UserDoc,
  WebhookHandshakeDoc,
} from '@/models/types';

export async function usersCollection(): Promise<Collection<UserDoc>> {
  return (await getDb()).collection<UserDoc>('users');
}

export async function notionConnectionsCollection(): Promise<Collection<NotionConnectionDoc>> {
  return (await getDb()).collection<NotionConnectionDoc>('notionConnections');
}

export async function googleConnectionsCollection(): Promise<Collection<GoogleConnectionDoc>> {
  return (await getDb()).collection<GoogleConnectionDoc>('googleConnections');
}

export async function analyticsConfigCollection(): Promise<Collection<AnalyticsConfigDoc>> {
  return (await getDb()).collection<AnalyticsConfigDoc>('analyticsConfig');
}

export async function emojiCommandClaimsCollection(): Promise<Collection<EmojiCommandClaimDoc>> {
  return (await getDb()).collection<EmojiCommandClaimDoc>('emojiCommandClaims');
}

export async function emojiGenerationsCollection(): Promise<Collection<EmojiGenerationDoc>> {
  return (await getDb()).collection<EmojiGenerationDoc>('emojiGenerations');
}

export async function analyticsSyncLocksCollection(): Promise<Collection<AnalyticsSyncLockDoc>> {
  return (await getDb()).collection<AnalyticsSyncLockDoc>('analyticsSyncLocks');
}

export async function analyticsSyncRunsCollection(): Promise<Collection<AnalyticsSyncRunDoc>> {
  return (await getDb()).collection<AnalyticsSyncRunDoc>('analyticsSyncRuns');
}

export async function webhookHandshakesCollection(): Promise<Collection<WebhookHandshakeDoc>> {
  return (await getDb()).collection<WebhookHandshakeDoc>('webhookHandshakes');
}

let indexesEnsured = false;

/** Creates all required indexes once. Safe to call repeatedly. */
export async function ensureIndexes(): Promise<void> {
  if (indexesEnsured) {
    return;
  }

  const db = await getDb();

  await db.collection('users').createIndex({ email: 1 }, { unique: true });

  await db
    .collection('notionConnections')
    .createIndex({ userId: 1, product: 1 }, { unique: true });
  await db
    .collection('notionConnections')
    .createIndex({ product: 1, workspaceId: 1 }, { unique: true });

  await db.collection('googleConnections').createIndex({ userId: 1 }, { unique: true });
  await db.collection('analyticsConfig').createIndex({ userId: 1 }, { unique: true });

  await db.collection('emojiCommandClaims').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await db.collection('analyticsSyncLocks').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });

  await db.collection('emojiGenerations').createIndex({ userId: 1, completedAt: -1 });
  await db.collection('analyticsSyncRuns').createIndex({ userId: 1, completedAt: -1 });

  indexesEnsured = true;
}
