import { NextResponse, type NextRequest } from 'next/server';
import type { WithId } from 'mongodb';

import { decryptSecret } from '@/lib/crypto/secretBox';
import { readRunSyncNowFlag } from '@/lib/analytics/control-panel';
import { syncAnalyticsForUser } from '@/lib/analytics/sync';
import {
  findConnectionByWorkspace,
  recordWebhookReceived,
  savePendingVerificationToken,
} from '@/lib/notion/connection';
import { createNotionSdkClient } from '@/lib/notion/sdkClient';
import { logVerificationToken, parseWebhookEvent } from '@/lib/notion/webhookEvents';
import { verifyWebhookSignature } from '@/lib/notion/webhookSignature';
import type { NotionConnectionDoc } from '@/models/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ack = () => NextResponse.json({ ok: true }, { status: 200 });

// React only to the Control Panel page, and only when "Run sync now" is checked.
// The sync resets the box, so the resulting "box now false" event is a harmless
// no-op. Fire-and-forget so a slow sync can't make Notion retry the delivery.
const handleVerifiedEvent = async (
  connection: WithId<NotionConnectionDoc>,
  entity: { id: string; type: string } | undefined,
): Promise<void> => {
  if (entity?.type !== 'page') {
    return;
  }

  const notion = createNotionSdkClient(decryptSecret(connection.accessToken));
  if (!(await readRunSyncNowFlag(notion, entity.id))) {
    return;
  }

  await syncAnalyticsForUser(connection.userId);
};

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const event = parseWebhookEvent(rawBody);

  if (event.verification_token !== undefined) {
    await savePendingVerificationToken('analytics', event.verification_token);
    logVerificationToken('analytics', event.verification_token);
    return ack();
  }

  if (!event.workspace_id) {
    return ack();
  }

  const connection = await findConnectionByWorkspace('analytics', event.workspace_id);
  if (!connection || !connection.webhookSecret) {
    return ack();
  }

  const signature = req.headers.get('x-notion-signature') ?? undefined;
  if (!verifyWebhookSignature(rawBody, signature, decryptSecret(connection.webhookSecret))) {
    console.warn('[analytics webhook] invalid signature; ignoring.');
    return ack();
  }

  await recordWebhookReceived(connection._id);

  void handleVerifiedEvent(connection, event.entity).catch((error: unknown) => {
    console.error('[analytics webhook] failed handling event:', error);
  });

  return ack();
}
