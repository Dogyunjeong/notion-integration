import { NextResponse } from 'next/server';

import { requireUserId, UnauthorizedError } from '@/lib/auth/session';
import { analyticsConfigCollection } from '@/lib/db/collections';
import { requireAnalyticsNotionToken } from '@/lib/analytics/connections';
import { setupAnalyticsDatabases } from '@/lib/analytics/setup-databases';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DEFAULT_SYNC_LOOKBACK_DAYS = 30;

export async function POST(req: Request) {
  let userId;

  try {
    userId = await requireUserId();
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
    }

    throw error;
  }

  const body = (await req.json().catch(() => null)) as { parentPageId?: unknown } | null;
  const parentPageId = body?.parentPageId;

  if (typeof parentPageId !== 'string' || parentPageId.trim() === '') {
    return NextResponse.json({ error: 'A Notion parent page id is required.' }, { status: 400 });
  }

  try {
    const token = await requireAnalyticsNotionToken(userId);
    const ids = await setupAnalyticsDatabases(token, parentPageId.trim());
    const now = new Date();
    const analyticsConfigs = await analyticsConfigCollection();

    await analyticsConfigs.updateOne(
      { userId },
      {
        $set: {
          metricsDataSourceId: ids.metricsDataSourceId,
          controlDataSourceId: ids.controlDataSourceId,
          controlPageId: ids.controlPageId ?? null,
          syncLookbackDays: DEFAULT_SYNC_LOOKBACK_DAYS,
          updatedAt: now,
        },
        $setOnInsert: { userId, createdAt: now },
      },
      { upsert: true },
    );

    return NextResponse.json(ids);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Database setup failed.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
