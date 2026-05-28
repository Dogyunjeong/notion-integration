import { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';

import { getUserId } from '@/lib/auth/session';
import { listGenerations } from '@/lib/emoji/generationHistory';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const items = await listGenerations(new ObjectId(userId));
  return NextResponse.json({ items });
}
