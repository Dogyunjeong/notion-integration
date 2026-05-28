/**
 * Generates a PNG image from a prompt using OpenAI's gpt-image-2 model
 * and returns the raw bytes, ready to be uploaded to Notion.
 */
import OpenAI from 'openai';

import { env } from '@/lib/env';

// Image generation can take a while; cap it so a hung request never holds a
// command claim open indefinitely (see ./commandGuard).
const IMAGE_REQUEST_TIMEOUT_MS = 120_000;

// Constructed lazily on first use so importing this module (e.g. during the
// build's page-data collection) does not require OPENAI_API_KEY to be set.
let client: OpenAI | undefined;

function openaiClient(): OpenAI {
  if (!client) {
    client = new OpenAI({
      apiKey: env.openaiApiKey(),
      timeout: IMAGE_REQUEST_TIMEOUT_MS,
      maxRetries: 1,
    });
  }
  return client;
}

const IMAGE_MODEL = 'gpt-image-2';

// Square suits a page icon or a body illustration; landscape suits a page cover
// banner. Callers pick the shape that fits where the image will be attached.
export type ImageSize = '1024x1024' | '1536x1024';
const DEFAULT_IMAGE_SIZE: ImageSize = '1024x1024';

export async function generateImage(
  prompt: string,
  size: ImageSize = DEFAULT_IMAGE_SIZE,
): Promise<Buffer> {
  const response = await openaiClient().images.generate({
    model: IMAGE_MODEL,
    prompt,
    size,
    n: 1,
  });

  const base64Image = response.data?.[0]?.b64_json;

  if (base64Image === undefined) {
    throw new Error('Image generation returned no image data');
  }

  return Buffer.from(base64Image, 'base64');
}
