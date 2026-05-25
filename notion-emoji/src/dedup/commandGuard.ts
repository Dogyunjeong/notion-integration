/**
 * Process-local guard that prevents the same command from being handled twice.
 *
 * Notion's page.content_updated webhook is aggregated and delayed, so several
 * events can describe the same edit, and our own deletion of the command line
 * fires yet another event. A naive "release as soon as we finish" lock leaves a
 * window where a delayed event re-claims the block before the deletion is
 * visible on Notion's read path — producing a duplicate image. So a claimed
 * block stays claimed for CLAIM_TTL_MS (long enough for the delete to
 * propagate) instead of being released on success.
 *
 * IMPORTANT: this guard is in-memory and per-process. The service MUST run as a
 * single replica. Running multiple instances gives each its own guard and will
 * produce duplicate images; that requires a shared store (e.g. Redis SET NX EX
 * keyed by block id with a TTL covering generation time).
 */

const CLAIM_TTL_MS = 5 * 60 * 1000;

// blockId -> claim expiry timestamp (ms since epoch)
const claims = new Map<string, number>();

function evictExpired(now: number): void {
  claims.forEach((expiresAt, blockId) => {
    if (expiresAt <= now) {
      claims.delete(blockId);
    }
  });
}

/** Claims a block for processing. Returns false if it is already claimed. */
export function claimCommand(blockId: string): boolean {
  const now = Date.now();
  evictExpired(now);

  if (claims.has(blockId)) {
    return false;
  }

  claims.set(blockId, now + CLAIM_TTL_MS);
  return true;
}

/**
 * Releases a claim so the command can be retried. Use ONLY when processing
 * failed before the image was attached — never after a successful attach, or a
 * delayed webhook could regenerate a duplicate.
 */
export function releaseCommand(blockId: string): void {
  claims.delete(blockId);
}
