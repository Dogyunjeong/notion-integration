/**
 * Small loaders for the per-user analytics connections/config. Shared by the
 * setup, status, and webhook routes so the Mongo shape and decryption live in one
 * place rather than being re-derived per route.
 */
import type { ObjectId } from 'mongodb';

import { decryptSecret } from '@/lib/crypto/secretBox';
import { notionConnectionsCollection } from '@/lib/db/collections';
import type { NotionConnectionDoc } from '@/models/types';

export const findAnalyticsNotionConnection = async (
  userId: ObjectId,
): Promise<NotionConnectionDoc | null> => {
  const notionConnections = await notionConnectionsCollection();
  return notionConnections.findOne({ userId, product: 'analytics' });
};

// Returns the decrypted Notion access token for analytics, or throws a clear
// error the route can map to a 400 so the user knows to connect Notion first.
export const requireAnalyticsNotionToken = async (userId: ObjectId): Promise<string> => {
  const connection = await findAnalyticsNotionConnection(userId);

  if (connection === null) {
    throw new Error('Notion is not connected for analytics. Connect Notion first.');
  }

  return decryptSecret(connection.accessToken);
};
