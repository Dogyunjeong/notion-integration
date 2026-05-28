import { describe, it, expect } from 'vitest';
import { createHmac } from 'node:crypto';
import { verifyWebhookSignature } from '@/lib/notion/webhookSignature';
import { parseWebhookEvent } from '@/lib/notion/webhookEvents';

const WEBHOOK_SECRET = 'secret_test_token';

const signNotionBody = (rawBody: string): string => {
  return `sha256=${createHmac('sha256', WEBHOOK_SECRET).update(rawBody, 'utf8').digest('hex')}`;
};

// The analytics webhook route verifies the raw body against the per-integration
// secret and routes events by entity/workspace — these tests pin that contract.
describe('verifyWebhookSignature (analytics webhook)', () => {
  it('accepts a correctly signed body', () => {
    const rawBody = JSON.stringify({ type: 'page.properties_updated' });

    expect(verifyWebhookSignature(rawBody, signNotionBody(rawBody), WEBHOOK_SECRET)).toBe(true);
  });

  it('rejects a tampered body against a valid signature', () => {
    const signedBody = JSON.stringify({ type: 'page.properties_updated' });
    const signature = signNotionBody(signedBody);
    const tamperedBody = JSON.stringify({ type: 'evil.injected' });

    expect(verifyWebhookSignature(tamperedBody, signature, WEBHOOK_SECRET)).toBe(false);
  });

  it('rejects a missing signature, wrong-length signature, or missing secret', () => {
    const rawBody = '{}';

    expect(verifyWebhookSignature(rawBody, undefined, WEBHOOK_SECRET)).toBe(false);
    expect(verifyWebhookSignature(rawBody, 'sha256=deadbeef', WEBHOOK_SECRET)).toBe(false);
    expect(verifyWebhookSignature(rawBody, signNotionBody(rawBody), undefined)).toBe(false);
  });
});

describe('parseWebhookEvent (analytics webhook)', () => {
  it('extracts the handshake verification token', () => {
    expect(parseWebhookEvent(JSON.stringify({ verification_token: 'abc123' })).verification_token).toBe('abc123');
  });

  it('extracts the workspace id and entity from an event', () => {
    const event = parseWebhookEvent(
      JSON.stringify({
        type: 'page.properties_updated',
        workspace_id: 'ws-1',
        entity: { id: 'page-1', type: 'page' },
      }),
    );

    expect(event.workspace_id).toBe('ws-1');
    expect(event.entity).toEqual({ id: 'page-1', type: 'page' });
  });

  it('returns an empty object for non-JSON or empty bodies', () => {
    expect(parseWebhookEvent('')).toEqual({});
    expect(parseWebhookEvent('not json')).toEqual({});
  });
});
