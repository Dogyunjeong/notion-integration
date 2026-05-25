/**
 * POST /notion/webhook — entry point for Notion events.
 *
 * Order matters: the verification handshake arrives before we have a signing
 * key, so it is handled first. Every other event must pass signature
 * verification. For page.content_updated we respond 200 immediately and process
 * the page in the background, because Notion retries on slow responses.
 */
import type { FastifyInstance, FastifyRequest } from 'fastify';

import { handleVerificationToken } from './handleVerificationToken.js';
import { verifyWebhookSignature } from './verifyWebhookSignature.js';
import { processPageCommands } from '../command/processPageCommands.js';

type WebhookBody = {
  verification_token?: string;
  type?: string;
  entity?: { id: string; type: string };
};

function readSignature(request: FastifyRequest): string | undefined {
  const signature = request.headers['x-notion-signature'];

  if (typeof signature === 'string') {
    return signature;
  }

  return undefined;
}

export async function webhookRoute(fastify: FastifyInstance): Promise<void> {
  fastify.post('/notion/webhook', async (request, reply) => {
    const body = (request.body ?? {}) as WebhookBody;

    if (body.verification_token !== undefined) {
      handleVerificationToken(body.verification_token);
      return reply.code(200).send({ ok: true });
    }

    if (request.rawBody === undefined) {
      return reply.code(400).send({ error: 'missing body' });
    }

    if (!verifyWebhookSignature(request.rawBody, readSignature(request))) {
      return reply.code(401).send({ error: 'invalid signature' });
    }

    if (body.type === 'page.content_updated' && body.entity?.type === 'page') {
      const pageId = body.entity.id;

      void processPageCommands(pageId).catch((error) => {
        console.error(`Failed processing page ${pageId}:`, error);
      });
    }

    return reply.code(200).send({ ok: true });
  });
}
