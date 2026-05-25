/**
 * Fastify bootstrap. Keeps the raw request body alongside the parsed JSON so
 * the webhook route can verify the HMAC signature against the exact bytes
 * Notion signed.
 */
import Fastify from 'fastify';

import { config } from './config.js';
import { webhookRoute } from './webhook/webhookRoute.js';

declare module 'fastify' {
  interface FastifyRequest {
    rawBody?: Buffer;
  }
}

async function start(): Promise<void> {
  const fastify = Fastify({ logger: true });

  fastify.addContentTypeParser(
    'application/json',
    { parseAs: 'buffer' },
    (request, body, done) => {
      const raw = body as Buffer;
      request.rawBody = raw;

      if (raw.length === 0) {
        done(null, {});
        return;
      }

      try {
        done(null, JSON.parse(raw.toString('utf8')));
      } catch (error) {
        done(error as Error);
      }
    },
  );

  await fastify.register(webhookRoute);
  await fastify.listen({ port: config.port, host: '0.0.0.0' });

  if (config.notionWebhookToken === undefined) {
    fastify.log.warn(
      'NOTION_WEBHOOK_TOKEN is not set. The verification handshake will work, ' +
        'but real events are rejected until you set the token and restart.',
    );
  }
}

start().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
