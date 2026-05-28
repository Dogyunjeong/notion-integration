/**
 * POST /api/emoji/webhook — Notion events for the emoji product.
 *
 * The handshake (verification_token) arrives with no workspace_id, so we just
 * capture it for the UI. Real events route to a connection by workspace_id and
 * are verified with that connection's own webhook secret. We always ack 200 so
 * Notion doesn't retry events we can't act on, and process matched events in the
 * background.
 */
import { NextResponse } from 'next/server';

import { decryptSecret } from '@/lib/crypto/secretBox';
import { processPageCommands } from '@/lib/emoji/processPageCommands';
import {
  findConnectionByWorkspace,
  recordWebhookReceived,
  savePendingVerificationToken,
} from '@/lib/notion/connection';
import { logVerificationToken, parseWebhookEvent } from '@/lib/notion/webhookEvents';
import { verifyWebhookSignature } from '@/lib/notion/webhookSignature';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const raw = await req.text();
  const body = parseWebhookEvent(raw);

  if (body.verification_token !== undefined) {
    await savePendingVerificationToken('emoji', body.verification_token);
    logVerificationToken('emoji', body.verification_token);
    return NextResponse.json({ ok: true });
  }

  if (!body.workspace_id) {
    return NextResponse.json({ ok: true });
  }

  const conn = await findConnectionByWorkspace('emoji', body.workspace_id);
  if (!conn || !conn.webhookSecret) {
    return NextResponse.json({ ok: true });
  }

  const valid = verifyWebhookSignature(
    raw,
    req.headers.get('x-notion-signature') ?? undefined,
    decryptSecret(conn.webhookSecret),
  );
  if (!valid) {
    console.warn('[emoji webhook] invalid signature; ignoring.');
    return NextResponse.json({ ok: true });
  }

  await recordWebhookReceived(conn._id);

  if (body.type === 'page.content_updated' && body.entity?.type === 'page') {
    const token = decryptSecret(conn.accessToken);
    void processPageCommands(body.entity.id, token, conn.userId).catch(console.error);
  }

  return NextResponse.json({ ok: true });
}
