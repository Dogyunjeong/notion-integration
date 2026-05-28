/** Clears all per-user emoji data on a full disconnect/reset. */
import type { ObjectId } from 'mongodb';

import { emojiCommandClaimsCollection, emojiGenerationsCollection } from '@/lib/db/collections';

export async function clearEmojiData(userId: ObjectId): Promise<void> {
  const generations = await emojiGenerationsCollection();
  await generations.deleteMany({ userId });

  const claims = await emojiCommandClaimsCollection();
  await claims.deleteMany({ userId });
}
