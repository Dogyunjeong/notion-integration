import { describe, it, expect } from 'vitest';
import { createHmac } from 'node:crypto';
import {
  isValidNotionSignature,
  readEventEntity,
  readVerificationToken,
} from '../src/notion/verify-notion-webhook';

const WEBHOOK_SECRET = 'secret_test_token';

const signNotionBody = (rawBody: Buffer): string => {
  return `sha256=${createHmac('sha256', WEBHOOK_SECRET).update(rawBody).digest('hex')}`;
};

describe('isValidNotionSignature', () => {
  it('accepts a correctly signed body', () => {
    const rawBody = Buffer.from(JSON.stringify({ type: 'page.properties_updated' }));

    expect(isValidNotionSignature(rawBody, signNotionBody(rawBody), WEBHOOK_SECRET)).toBe(true);
  });

  it('rejects a tampered body against a valid signature', () => {
    const signedBody = Buffer.from(JSON.stringify({ type: 'page.properties_updated' }));
    const signature = signNotionBody(signedBody);
    const tamperedBody = Buffer.from(JSON.stringify({ type: 'evil.injected' }));

    expect(isValidNotionSignature(tamperedBody, signature, WEBHOOK_SECRET)).toBe(false);
  });

  it('rejects a missing or wrong-length signature header', () => {
    const rawBody = Buffer.from('{}');

    expect(isValidNotionSignature(rawBody, undefined, WEBHOOK_SECRET)).toBe(false);
    expect(isValidNotionSignature(rawBody, 'sha256=deadbeef', WEBHOOK_SECRET)).toBe(false);
  });
});

describe('readVerificationToken', () => {
  it('extracts the handshake token', () => {
    expect(readVerificationToken({ verification_token: 'abc123' })).toBe('abc123');
  });

  it('returns undefined for non-handshake payloads', () => {
    expect(readVerificationToken({ type: 'page.created' })).toBeUndefined();
    expect(readVerificationToken(null)).toBeUndefined();
  });
});

describe('readEventEntity', () => {
  it('extracts the entity id and type from an event', () => {
    const entity = readEventEntity({ type: 'page.properties_updated', entity: { id: 'page-1', type: 'page' } });

    expect(entity).toEqual({ id: 'page-1', type: 'page' });
  });

  it('returns undefined when the entity is absent or malformed', () => {
    expect(readEventEntity({ type: 'page.created' })).toBeUndefined();
    expect(readEventEntity({ entity: { id: 42 } })).toBeUndefined();
  });
});
