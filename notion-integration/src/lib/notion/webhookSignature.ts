/**
 * Verifies the X-Notion-Signature header. Notion signs each event body with
 * HMAC-SHA256 keyed by the per-integration verification token, formatted as
 * "sha256=<hex>". The secret is passed in because each product (emoji,
 * analytics) has its own integration and therefore its own signing secret.
 */
import crypto from 'node:crypto';

export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | undefined,
  secret: string | undefined,
): boolean {
  if (!secret || !signatureHeader) {
    return false;
  }

  const expected =
    'sha256=' + crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');

  const expectedBytes = Buffer.from(expected);
  const actualBytes = Buffer.from(signatureHeader);

  if (expectedBytes.length !== actualBytes.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBytes, actualBytes);
}
