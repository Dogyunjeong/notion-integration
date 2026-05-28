/**
 * MongoDB-backed guard that prevents the same command from being handled twice
 * across all running instances.
 *
 * Notion's page.content_updated webhook is aggregated and delayed, so several
 * events can describe the same edit, and our own deletion of the command line
 * fires yet another event. A naive "release as soon as we finish" lock leaves a
 * window where a delayed event re-claims the block before the deletion is
 * visible on Notion's read path — producing a duplicate image. So a claimed
 * block stays claimed for CLAIM_TTL (long enough for the delete to propagate)
 * instead of being released on success. The collection's TTL index reaps
 * expired claims automatically.
 */
import type { ObjectId } from 'mongodb';

import { emojiCommandClaimsCollection } from '@/lib/db/collections';

const CLAIM_TTL_MS = 5 * 60 * 1000;
const DUPLICATE_KEY_ERROR = 11000;

/** Claims a block for processing. Returns false if it is already claimed. */
export async function claimCommand(blockId: string, userId: ObjectId): Promise<boolean> {
  const now = new Date();
  const claims = await emojiCommandClaimsCollection();

  try {
    await claims.insertOne({
      _id: blockId,
      userId,
      claimedAt: now,
      expiresAt: new Date(now.getTime() + CLAIM_TTL_MS),
    });
    return true;
  } catch (error) {
    if (typeof error === 'object' && error !== null && (error as { code?: number }).code === DUPLICATE_KEY_ERROR) {
      return false;
    }
    throw error;
  }
}

/**
 * Releases a claim so the command can be retried. Use ONLY when processing
 * failed before the image was attached — never after a successful attach, or a
 * delayed webhook could regenerate a duplicate.
 */
export async function releaseCommand(blockId: string): Promise<void> {
  const claims = await emojiCommandClaimsCollection();
  await claims.deleteOne({ _id: blockId });
}
