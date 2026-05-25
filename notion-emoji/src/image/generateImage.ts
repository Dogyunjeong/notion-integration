/**
 * Generates a PNG image from a prompt using OpenAI's gpt-image-2 model
 * and returns the raw bytes, ready to be uploaded to Notion.
 */
import OpenAI from 'openai';

import { config } from '../config.js';

// Image generation can take a while; cap it so a hung request never holds a
// command claim open indefinitely (see ../dedup/commandGuard).
const IMAGE_REQUEST_TIMEOUT_MS = 120_000;

const openai = new OpenAI({
  apiKey: config.openaiApiKey,
  timeout: IMAGE_REQUEST_TIMEOUT_MS,
  maxRetries: 2,
});

const IMAGE_MODEL = 'gpt-image-2';
const IMAGE_SIZE = '1024x1024';

export async function generateImage(prompt: string): Promise<Buffer> {
  const response = await openai.images.generate({
    model: IMAGE_MODEL,
    prompt,
    size: IMAGE_SIZE,
    n: 1,
  });

  const base64Image = response.data?.[0]?.b64_json;

  if (base64Image === undefined) {
    throw new Error('Image generation returned no image data');
  }

  return Buffer.from(base64Image, 'base64');
}
