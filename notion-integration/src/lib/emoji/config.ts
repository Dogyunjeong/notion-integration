/**
 * Resolver for the emoji product's app-level config (currently just the OpenAI
 * key). Stored encrypted in a single global MongoDB document set via the
 * /emoji/settings UI, with an environment-variable fallback so the app can run
 * with neither preset. The Notion connection itself lives per-user in
 * notionConnections (see lib/notion/connection.ts), not here.
 */
import { decryptSecret, encryptSecret } from '@/lib/crypto/secretBox';
import { emojiConfigCollection } from '@/lib/db/collections';
import { env } from '@/lib/env';
import type { EmojiConfigDoc } from '@/models/types';

const CONFIG_ID = 'emoji' as const;

export class EmojiNotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EmojiNotConfiguredError';
  }
}

async function readConfig(): Promise<EmojiConfigDoc | null> {
  const configs = await emojiConfigCollection();
  return configs.findOne({ _id: CONFIG_ID });
}

function decryptOptional(value: string | undefined): string | undefined {
  return value ? decryptSecret(value) : undefined;
}

export async function getOpenAiApiKey(): Promise<string> {
  const doc = await readConfig();
  const key = decryptOptional(doc?.openaiApiKey) ?? env.openaiApiKeyOptional();

  if (!key) {
    throw new EmojiNotConfiguredError('OpenAI API key is not configured. Set it in Emoji settings.');
  }

  return key;
}

export interface EmojiConfigStatus {
  hasOpenAiKey: boolean;
}

export async function getEmojiConfigStatus(): Promise<EmojiConfigStatus> {
  const doc = await readConfig();
  return {
    hasOpenAiKey: Boolean(doc?.openaiApiKey ?? env.openaiApiKeyOptional()),
  };
}

export async function saveEmojiConfig(input: { openaiApiKey?: string }): Promise<void> {
  const openaiApiKey = input.openaiApiKey?.trim();
  if (!openaiApiKey) {
    return;
  }

  const configs = await emojiConfigCollection();
  await configs.updateOne(
    { _id: CONFIG_ID },
    { $set: { openaiApiKey: encryptSecret(openaiApiKey), updatedAt: new Date() } },
    { upsert: true },
  );
}
