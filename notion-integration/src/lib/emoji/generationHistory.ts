/**
 * Records and reads the per-user history of emoji image generations, so the
 * dashboard can show what was generated, from which command/prompt, and whether
 * it succeeded.
 */
import type { ObjectId } from 'mongodb';

import { emojiGenerationsCollection } from '@/lib/db/collections';
import type { EmojiGenerationStatus } from '@/models/types';

import type { CommandType } from './commandTypes';

export interface RecordGenerationInput {
  userId: ObjectId;
  command: CommandType;
  prompt: string;
  pageId: string;
  status: EmojiGenerationStatus;
  error?: string;
}

export async function recordGeneration(input: RecordGenerationInput): Promise<void> {
  const generations = await emojiGenerationsCollection();
  await generations.insertOne({ ...input, completedAt: new Date() });
}

export interface GenerationView {
  command: CommandType;
  prompt: string;
  pageId: string;
  status: EmojiGenerationStatus;
  error: string | null;
  completedAt: string;
}

export async function listGenerations(userId: ObjectId, limit = 25): Promise<GenerationView[]> {
  const generations = await emojiGenerationsCollection();
  const docs = await generations
    .find({ userId })
    .sort({ completedAt: -1 })
    .limit(limit)
    .toArray();

  return docs.map((doc) => ({
    command: doc.command,
    prompt: doc.prompt,
    pageId: doc.pageId,
    status: doc.status,
    error: doc.error ?? null,
    completedAt: doc.completedAt.toISOString(),
  }));
}
