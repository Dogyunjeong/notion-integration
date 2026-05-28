/**
 * Orchestrates a single page.content_updated event: read the page's blocks,
 * find any command lines, generate the image, attach it, and remove the
 * command line. Each command is claimed by block id (with a TTL) so delayed or
 * duplicate webhooks never regenerate the same image — see ./commandGuard.
 *
 * The Notion token is per-workspace, so we build one RawNotionClient up front
 * and thread it through every Notion call.
 */
import type { ObjectId } from 'mongodb';

import { createRawNotionClient, type RawNotionClient } from '@/lib/notion/rawClient';

import { parseCommand } from './parseCommand';
import type { CommandType, ParsedCommand } from './commandTypes';
import { fetchPageBlocks } from './notion/fetchPageBlocks';
import { uploadImageToNotion } from './notion/uploadImageToNotion';
import { setPageIcon } from './notion/setPageIcon';
import { setPageCover } from './notion/setPageCover';
import { appendImageBlock } from './notion/appendImageBlock';
import { deleteCommandBlock } from './notion/deleteCommandBlock';
import { generateImage, type ImageSize } from './generateImage';
import {
  iconPromptTemplate,
  imagePromptTemplate,
  thumbnailPromptTemplate,
} from './promptTemplates';
import { claimCommand, releaseCommand } from './commandGuard';

// Each command differs only in how it shapes the prompt, the image size, and
// where the result is attached. The three placement functions share the same
// (client, pageId, fileUploadId) signature, so one table describes every command.
type CommandSpec = {
  buildPrompt: (description: string) => string;
  size: ImageSize;
  attach: (client: RawNotionClient, pageId: string, fileUploadId: string) => Promise<void>;
};

const COMMAND_SPEC: Record<CommandType, CommandSpec> = {
  'page-icon': { buildPrompt: iconPromptTemplate, size: '1024x1024', attach: setPageIcon },
  icon: { buildPrompt: iconPromptTemplate, size: '1024x1024', attach: appendImageBlock },
  image: { buildPrompt: imagePromptTemplate, size: '1024x1024', attach: appendImageBlock },
  thumbnail: { buildPrompt: thumbnailPromptTemplate, size: '1536x1024', attach: setPageCover },
};

async function runCommand(
  client: RawNotionClient,
  pageId: string,
  command: ParsedCommand,
): Promise<void> {
  const spec = COMMAND_SPEC[command.type];
  const image = await generateImage(spec.buildPrompt(command.prompt), spec.size);
  const fileUploadId = await uploadImageToNotion(client, image);
  await spec.attach(client, pageId, fileUploadId);
}

async function deleteCommandBlockWithRetry(
  client: RawNotionClient,
  blockId: string,
): Promise<void> {
  try {
    await deleteCommandBlock(client, blockId);
    return;
  } catch (firstError) {
    console.warn(`Retrying delete of command block ${blockId}:`, firstError);
  }

  await deleteCommandBlock(client, blockId);
}

async function handleCommand(
  client: RawNotionClient,
  pageId: string,
  command: ParsedCommand,
  userId: ObjectId,
): Promise<void> {
  if (!(await claimCommand(command.blockId, userId))) {
    return;
  }

  try {
    await runCommand(client, pageId, command);
  } catch (error) {
    // Nothing was attached yet — release so the user can retry by editing.
    console.error(`Image generation failed for block ${command.blockId}:`, error);
    await releaseCommand(command.blockId);
    return;
  }

  // The image is attached. Remove the command line. If deletion ultimately
  // fails we KEEP the claim (do not release) so a later webhook can never
  // regenerate a duplicate image; the stale command line needs manual cleanup.
  try {
    await deleteCommandBlockWithRetry(client, command.blockId);
  } catch (error) {
    console.error(
      `Image attached but failed to delete command block ${command.blockId}; ` +
        'keeping claim to prevent a duplicate. Manual cleanup needed.',
      error,
    );
  }
}

export async function processPageCommands(
  pageId: string,
  token: string,
  userId: ObjectId,
): Promise<void> {
  const client = createRawNotionClient(token);
  const blocks = await fetchPageBlocks(client, pageId);
  const commands = blocks
    .map((block) => parseCommand(block))
    .filter((command): command is ParsedCommand => command !== null);

  await Promise.all(commands.map((command) => handleCommand(client, pageId, command, userId)));
}
