import type { Request, Response } from 'express';
import { readRunSyncNowFlag } from '../notion/control-panel';
import {
  NOTION_SIGNATURE_HEADER,
  isValidNotionSignature,
  readEventEntity,
  readVerificationToken,
} from '../notion/verify-notion-webhook';
import { runSyncSafely, type SyncDependencies } from '../sync/sync-analytics-to-notion';

// express.json's verify callback stashes the raw bytes here for HMAC checking.
export interface RawBodyRequest extends Request {
  rawBody?: Buffer;
}

// React to a verified event: only the Control Panel row, only when its
// "Run sync now" box is checked. Resetting that box later fires one more
// event whose box reads false — a harmless no-op, so no feedback loop.
const handleVerifiedEvent = async (deps: SyncDependencies, parsedBody: unknown): Promise<void> => {
  const entity = readEventEntity(parsedBody);

  if (entity?.type !== 'page') {
    return;
  }

  const isRunSyncNowChecked = await readRunSyncNowFlag(deps.notion, entity.id);

  if (!isRunSyncNowChecked) {
    return;
  }

  await runSyncSafely(deps, 'webhook');
};

export const createNotionWebhookHandler = (deps: SyncDependencies, webhookSecret: string | undefined) => {
  return async (req: Request, res: Response): Promise<void> => {
    const parsedBody = req.body as unknown;

    // 1) Handshake: the first POST carries a verification_token. Surface it so
    //    the operator can paste it into Notion's Webhooks tab + .env.
    const verificationToken = readVerificationToken(parsedBody);

    if (verificationToken !== undefined) {
      console.log('\n🔑 Notion webhook verification token — paste into Notion Webhooks tab AND .env NOTION_WEBHOOK_SECRET:');
      console.log(`   ${verificationToken}\n`);
      res.status(200).json({ ok: true });
      return;
    }

    // 2) Without the secret we cannot trust events — acknowledge but ignore.
    if (webhookSecret === undefined) {
      console.warn('Webhook event received but NOTION_WEBHOOK_SECRET is unset; ignoring until configured.');
      res.status(200).json({ ok: true });
      return;
    }

    const rawBody = (req as RawBodyRequest).rawBody ?? Buffer.alloc(0);
    const signature = req.header(NOTION_SIGNATURE_HEADER);

    if (!isValidNotionSignature(rawBody, signature, webhookSecret)) {
      res.status(401).json({ ok: false, error: 'invalid signature' });
      return;
    }

    // 3) Acknowledge fast (Notion retries non-2xx up to 8x), then process
    //    out of band so a slow sync can never trigger a duplicate delivery.
    res.status(200).json({ ok: true });

    void handleVerifiedEvent(deps, parsedBody).catch((error: unknown) => {
      console.error('[webhook] failed handling event:', error);
    });
  };
};
