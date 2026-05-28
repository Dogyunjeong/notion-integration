import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';

import { getUserId } from '@/lib/auth/session';
import { notionConnectionsCollection } from '@/lib/db/collections';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const userId = await getUserId();

  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const connections = await notionConnectionsCollection();
  const conn = await connections.findOne({ userId: new ObjectId(userId), product: 'emoji' });

  if (!conn) {
    return NextResponse.json({ connected: false });
  }

  return NextResponse.json({ connected: true, workspaceName: conn.workspaceName });
}
