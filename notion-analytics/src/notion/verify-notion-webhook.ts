import { createHmac, timingSafeEqual } from 'node:crypto';

// Express lowercases header names; look it up in lowercase.
export const NOTION_SIGNATURE_HEADER = 'x-notion-signature';

// Notion signs every delivery as `sha256=<hex>`, HMAC-SHA256 over the RAW
// request body bytes, keyed by the verification token from the handshake.
// We hash the raw bytes (not a re-serialized JSON) to match Notion exactly.
export const isValidNotionSignature = (
  rawBody: Buffer,
  signatureHeader: string | undefined,
  webhookSecret: string,
): boolean => {
  if (signatureHeader === undefined || signatureHeader === '') {
    return false;
  }

  const expectedSignature = `sha256=${createHmac('sha256', webhookSecret).update(rawBody).digest('hex')}`;
  const expectedBuffer = Buffer.from(expectedSignature);
  const receivedBuffer = Buffer.from(signatureHeader);

  // timingSafeEqual throws on length mismatch, so guard before comparing.
  if (expectedBuffer.length !== receivedBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, receivedBuffer);
};

// The one-time handshake body Notion POSTs when a subscription is created.
export const readVerificationToken = (parsedBody: unknown): string | undefined => {
  if (typeof parsedBody !== 'object' || parsedBody === null) {
    return undefined;
  }

  const token = (parsedBody as Record<string, unknown>)['verification_token'];

  if (typeof token !== 'string') {
    return undefined;
  }

  return token;
};

export interface NotionEventEntity {
  readonly id: string;
  readonly type: string;
}

// Webhook events carry only a signal (entity id + type), never the new value —
// so the handler must follow up with an API read to learn what changed.
export const readEventEntity = (parsedBody: unknown): NotionEventEntity | undefined => {
  if (typeof parsedBody !== 'object' || parsedBody === null) {
    return undefined;
  }

  const entity = (parsedBody as Record<string, unknown>)['entity'];

  if (typeof entity !== 'object' || entity === null) {
    return undefined;
  }

  const id = (entity as Record<string, unknown>)['id'];
  const type = (entity as Record<string, unknown>)['type'];

  if (typeof id !== 'string' || typeof type !== 'string') {
    return undefined;
  }

  return { id, type };
};
