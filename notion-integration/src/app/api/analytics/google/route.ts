import { NextResponse } from 'next/server';

import { authUserId } from '@/lib/auth/apiAuth';
import { InvalidServiceAccountError, parseServiceAccount } from '@/lib/analytics/serviceAccount';
import { encryptSecret } from '@/lib/crypto/secretBox';
import { googleConnectionsCollection } from '@/lib/db/collections';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await authUserId();
  if ('response' in auth) return auth.response;

  const connections = await googleConnectionsCollection();
  const conn = await connections.findOne({ userId: auth.userId });

  return NextResponse.json({
    connected: conn !== null,
    clientEmail: conn?.clientEmail ?? null,
    ga4PropertyId: conn?.ga4PropertyId ?? null,
  });
}

export async function POST(req: Request) {
  const auth = await authUserId();
  if ('response' in auth) return auth.response;

  const body = (await req.json().catch(() => null)) as {
    serviceAccountJson?: unknown;
    ga4PropertyId?: unknown;
  } | null;
  if (!body) {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const connections = await googleConnectionsCollection();
  const now = new Date();

  if (typeof body.serviceAccountJson === 'string' && body.serviceAccountJson.trim()) {
    let clientEmail: string;
    try {
      ({ clientEmail } = parseServiceAccount(body.serviceAccountJson));
    } catch (error) {
      if (error instanceof InvalidServiceAccountError) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      throw error;
    }

    await connections.updateOne(
      { userId: auth.userId },
      {
        $set: {
          serviceAccountJson: encryptSecret(body.serviceAccountJson),
          clientEmail,
          updatedAt: now,
        },
        $setOnInsert: { userId: auth.userId, createdAt: now },
      },
      { upsert: true },
    );
  }

  if (typeof body.ga4PropertyId === 'string') {
    const ga4PropertyId = body.ga4PropertyId.trim();
    const result = await connections.updateOne(
      { userId: auth.userId },
      { $set: { ga4PropertyId: ga4PropertyId || null, updatedAt: now } },
    );
    if (result.matchedCount === 0) {
      return NextResponse.json(
        { error: 'Submit the service account JSON before setting a property.' },
        { status: 400 },
      );
    }
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const auth = await authUserId();
  if ('response' in auth) return auth.response;

  const connections = await googleConnectionsCollection();
  await connections.deleteOne({ userId: auth.userId });
  return NextResponse.json({ ok: true });
}
