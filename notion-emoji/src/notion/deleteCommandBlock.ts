/**
 * Deletes the block that held the command line, so the command appears to
 * "run" and disappear. The resulting content change re-triggers the webhook,
 * but the re-scan finds no command and harmlessly no-ops.
 */
import { notionRequest } from './notionClient.js';

export async function deleteCommandBlock(blockId: string): Promise<void> {
  await notionRequest('DELETE', `/blocks/${blockId}`);
}
