/**
 * Deletes the block that held the command line, so the command appears to
 * "run" and disappear. The resulting content change re-triggers the webhook,
 * but the re-scan finds no command and harmlessly no-ops.
 */
import type { RawNotionClient } from '@/lib/notion/rawClient';

export async function deleteCommandBlock(
  client: RawNotionClient,
  blockId: string,
): Promise<void> {
  await client.request('DELETE', `/blocks/${blockId}`);
}
