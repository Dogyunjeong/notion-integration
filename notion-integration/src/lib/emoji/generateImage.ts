/**
 * Generates a PNG image from a prompt using OpenAI's gpt-image-2 model
 * and returns the raw bytes, ready to be uploaded to Notion.
 */
import OpenAI from 'openai';

import { getOpenAiApiKey } from '@/lib/emoji/config';

// Image generation can take a while; cap it so a hung request never holds a
// command claim open indefinitely (see ./commandGuard).
const IMAGE_REQUEST_TIMEOUT_MS = 120_000;

// Cached by the resolved key so a key changed via the settings UI takes effect
// without a restart, while repeated calls reuse the same client.
let cached: { key: string; client: OpenAI } | undefined;

async function openaiClient(): Promise<OpenAI> {
  const key = await getOpenAiApiKey();
  if (!cached || cached.key !== key) {
    cached = {
      key,
      client: new OpenAI({
        apiKey: key,
        timeout: IMAGE_REQUEST_TIMEOUT_MS,
        maxRetries: 1,
      }),
    };
  }
  return cached.client;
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
  const response = await (await openaiClient()).images.generate({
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
