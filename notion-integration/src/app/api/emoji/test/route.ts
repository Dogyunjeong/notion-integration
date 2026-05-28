/**
 * POST /api/emoji/test — manual end-to-end trigger. Runs the same page
 * processing the webhook would, against a pasted page id, using the caller's
 * stored connection. Awaits completion so the UI can surface success or error.
 */
import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';

import { requireUserId, UnauthorizedError } from '@/lib/auth/session';
import { decryptSecret } from '@/lib/crypto/secretBox';
import { notionConnectionsCollection } from '@/lib/db/collections';
import { processPageCommands } from '@/lib/emoji/processPageCommands';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  let userId: ObjectId;
  try {
    userId = await requireUserId();
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    throw error;
  }

  const body = (await req.json().catch(() => null)) as { pageId?: unknown } | null;
  const pageId = typeof body?.pageId === 'string' ? body.pageId.trim() : '';

  if (pageId === '') {
    return NextResponse.json({ error: 'pageId is required.' }, { status: 400 });
  }

  const connections = await notionConnectionsCollection();
  const conn = await connections.findOne({ userId, product: 'emoji' });

  if (!conn) {
    return NextResponse.json({ error: 'Notion is not connected.' }, { status: 404 });
  }

  const token = decryptSecret(conn.accessToken);
  await processPageCommands(pageId, token, userId);

  return NextResponse.json({ ok: true });
}
