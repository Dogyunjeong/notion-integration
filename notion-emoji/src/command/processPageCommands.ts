/**
 * Orchestrates a single page.content_updated event: read the page's blocks,
 * find any command lines, generate the image, attach it, and remove the
 * command line. Each command is claimed by block id (with a TTL) so delayed or
 * duplicate webhooks never regenerate the same image — see ../dedup/commandGuard.
 */
import { parseCommand } from './parseCommand.js';
import type { ParsedCommand } from './commandTypes.js';
import { fetchPageBlocks } from '../notion/fetchPageBlocks.js';
import { uploadImageToNotion } from '../notion/uploadImageToNotion.js';
import { setPageIcon } from '../notion/setPageIcon.js';
import { appendImageBlock } from '../notion/appendImageBlock.js';
import { deleteCommandBlock } from '../notion/deleteCommandBlock.js';
import { generateImage } from '../image/generateImage.js';
import { iconPromptTemplate, imagePromptTemplate } from '../image/promptTemplates.js';
import { claimCommand, releaseCommand } from '../dedup/commandGuard.js';

async function attachIcon(pageId: string, prompt: string): Promise<void> {
  const image = await generateImage(iconPromptTemplate(prompt));
  const fileUploadId = await uploadImageToNotion(image);
  await setPageIcon(pageId, fileUploadId);
}

async function attachImageBlock(pageId: string, prompt: string): Promise<void> {
  const image = await generateImage(imagePromptTemplate(prompt));
  const fileUploadId = await uploadImageToNotion(image);
  await appendImageBlock(pageId, fileUploadId);
}

async function runCommand(pageId: string, command: ParsedCommand): Promise<void> {
  switch (command.type) {
    case 'icon':
      await attachIcon(pageId, command.prompt);
      return;
    case 'image':
      await attachImageBlock(pageId, command.prompt);
      return;
  }
}

async function deleteCommandBlockWithRetry(blockId: string): Promise<void> {
  try {
    await deleteCommandBlock(blockId);
    return;
  } catch (firstError) {
    console.warn(`Retrying delete of command block ${blockId}:`, firstError);
  }

  await deleteCommandBlock(blockId);
}

async function handleCommand(pageId: string, command: ParsedCommand): Promise<void> {
  if (!claimCommand(command.blockId)) {
    return;
  }

  try {
    await runCommand(pageId, command);
  } catch (error) {
    // Nothing was attached yet — release so the user can retry by editing.
    console.error(`Image generation failed for block ${command.blockId}:`, error);
    releaseCommand(command.blockId);
    return;
  }

  // The image is attached. Remove the command line. If deletion ultimately
  // fails we KEEP the claim (do not release) so a later webhook can never
  // regenerate a duplicate image; the stale command line needs manual cleanup.
  try {
    await deleteCommandBlockWithRetry(command.blockId);
  } catch (error) {
    console.error(
      `Image attached but failed to delete command block ${command.blockId}; ` +
        'keeping claim to prevent a duplicate. Manual cleanup needed.',
      error,
    );
  }
}

export async function processPageCommands(pageId: string): Promise<void> {
  const blocks = await fetchPageBlocks(pageId);
  const commands = blocks
    .map((block) => parseCommand(block))
    .filter((command): command is ParsedCommand => command !== null);

  await Promise.all(commands.map((command) => handleCommand(pageId, command)));
}
