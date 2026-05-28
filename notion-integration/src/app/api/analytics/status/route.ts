import { NextResponse } from 'next/server';

import { requireUserId, UnauthorizedError } from '@/lib/auth/session';
import { analyticsConfigCollection, googleConnectionsCollection } from '@/lib/db/collections';
import { findAnalyticsNotionConnection } from '@/lib/analytics/connections';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export interface AnalyticsStatus {
  notionConnected: boolean;
  notionWorkspaceName: string | null;
  googleConnected: boolean;
  googleClientEmail: string | null;
  ga4PropertyId: string | null;
  databasesSetUp: boolean;
  metricsDbName: string | null;
  metricsDatabaseId: string | null;
  syncLookbackDays: number | null;
  lastSyncedAt: string | null;
  lastSyncStatus: string | null;
}

export async function GET() {
  let userId;

  try {
    userId = await requireUserId();
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
    }

    throw error;
  }

  const notionConnection = await findAnalyticsNotionConnection(userId);
  const googleConnections = await googleConnectionsCollection();
  const googleConnection = await googleConnections.findOne({ userId });
  const analyticsConfigs = await analyticsConfigCollection();
  const analyticsConfig = await analyticsConfigs.findOne({ userId });

  const status: AnalyticsStatus = {
    notionConnected: notionConnection !== null,
    notionWorkspaceName: notionConnection?.workspaceName ?? null,
    googleConnected: googleConnection !== null,
    googleClientEmail: googleConnection?.clientEmail ?? null,
    ga4PropertyId: googleConnection?.ga4PropertyId ?? null,
    databasesSetUp: analyticsConfig !== null,
    metricsDbName: analyticsConfig?.metricsDbName ?? null,
    metricsDatabaseId: analyticsConfig?.metricsDatabaseId ?? null,
    syncLookbackDays: analyticsConfig?.syncLookbackDays ?? null,
    lastSyncedAt: analyticsConfig?.lastSyncedAt?.toISOString() ?? null,
    lastSyncStatus: analyticsConfig?.lastSyncStatus ?? null,
  };

  return NextResponse.json(status);
}
