import { NextResponse } from 'next/server';

import { requireUserId, UnauthorizedError } from '@/lib/auth/session';
import { syncAnalyticsForUser } from '@/lib/analytics/sync';
import { SyncAlreadyRunningError } from '@/lib/analytics/syncLock';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
  let userId;

  try {
    userId = await requireUserId();
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
    }

    throw error;
  }

  try {
    const result = await syncAnalyticsForUser(userId, 'manual');
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof SyncAlreadyRunningError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }

    const message = error instanceof Error ? error.message : 'Sync failed.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
