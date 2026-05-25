import express from 'express';
import type { Express } from 'express';
import type { SyncDependencies } from '../sync/sync-analytics-to-notion';
import { createNotionWebhookHandler, type RawBodyRequest } from './notion-webhook-route';

export const createApp = (deps: SyncDependencies, webhookSecret: string | undefined): Express => {
  const app = express();

  // Capture raw bytes during JSON parsing — the webhook signature is an HMAC
  // over exactly what Notion sent, so a re-serialized body would not match.
  app.use(
    express.json({
      verify: (req, _res, buf) => {
        (req as RawBodyRequest).rawBody = buf;
      },
    }),
  );

  app.get('/health', (_req, res) => {
    res.status(200).json({ ok: true });
  });

  app.post('/webhooks/notion', createNotionWebhookHandler(deps, webhookSecret));

  return app;
};
