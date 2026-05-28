/**
 * Orchestrates a single page.content_updated event: read the page's blocks,
 * find any command lines, generate the image, attach it, and remove the
 * command line. Each command is claimed by block id (with a TTL) so delayed or
 * duplicate webhooks never regenerate the same image — see ../dedup/commandGuard.
 */
import { parseCommand } from './parseCommand.js';
import type { CommandType, ParsedCommand } from './commandTypes.js';
import { fetchPageBlocks } from '../notion/fetchPageBlocks.js';
import { uploadImageToNotion } from '../notion/uploadImageToNotion.js';
import { setPageIcon } from '../notion/setPageIcon.js';
import { setPageCover } from '../notion/setPageCover.js';
import { appendImageBlock } from '../notion/appendImageBlock.js';
import { deleteCommandBlock } from '../notion/deleteCommandBlock.js';
import { generateImage, type ImageSize } from '../image/generateImage.js';
import {
  iconPromptTemplate,
  imagePromptTemplate,
  thumbnailPromptTemplate,
} from '../image/promptTemplates.js';
import { claimCommand, releaseCommand } from '../dedup/commandGuard.js';

// Each command differs only in how it shapes the prompt, the image size, and
// where the result is attached. The three placement functions share the same
// (pageId, fileUploadId) signature, so one table describes every command.
type CommandSpec = {
  buildPrompt: (description: string) => string;
  size: ImageSize;
  attach: (pageId: string, fileUploadId: string) => Promise<void>;
};

const COMMAND_SPEC: Record<CommandType, CommandSpec> = {
  'page-icon': { buildPrompt: iconPromptTemplate, size: '1024x1024', attach: setPageIcon },
  icon: { buildPrompt: iconPromptTemplate, size: '1024x1024', attach: appendImageBlock },
  image: { buildPrompt: imagePromptTemplate, size: '1024x1024', attach: appendImageBlock },
  thumbnail: { buildPrompt: thumbnailPromptTemplate, size: '1536x1024', attach: setPageCover },
};

async function runCommand(pageId: string, command: ParsedCommand): Promise<void> {
  const spec = COMMAND_SPEC[command.type];
  const image = await generateImage(spec.buildPrompt(command.prompt), spec.size);
  const fileUploadId = await uploadImageToNotion(image);
  await spec.attach(pageId, fileUploadId);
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
