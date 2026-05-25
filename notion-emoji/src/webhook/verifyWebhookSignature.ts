/**
 * Verifies the X-Notion-Signature header. Notion signs each event body with
 * HMAC-SHA256 using the verification token as the key, formatted as
 * "sha256=<hex>". Comparison is constant-time to avoid timing leaks.
 */
import crypto from 'node:crypto';

import { config } from '../config.js';

export function verifyWebhookSignature(
  rawBody: Buffer,
  signatureHeader: string | undefined,
): boolean {
  if (config.notionWebhookToken === undefined) {
    console.warn(
      'NOTION_WEBHOOK_TOKEN is not set — rejecting webhook event. ' +
        'Complete the handshake first, then set the token and restart.',
    );
    return false;
  }

  if (signatureHeader === undefined) {
    return false;
  }

  const expected =
    'sha256=' +
    crypto.createHmac('sha256', config.notionWebhookToken).update(rawBody).digest('hex');

  const expectedBytes = Buffer.from(expected);
  const actualBytes = Buffer.from(signatureHeader);

  if (expectedBytes.length !== actualBytes.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBytes, actualBytes);
}
