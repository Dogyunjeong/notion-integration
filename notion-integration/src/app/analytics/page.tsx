import Link from 'next/link';

import { AnalyticsDashboard } from '@/components/AnalyticsDashboard';
import { LogoutButton } from '@/components/LogoutButton';
import { requireUserId } from '@/lib/auth/session';
import { analyticsConfigCollection, googleConnectionsCollection } from '@/lib/db/collections';
import { findAnalyticsNotionConnection } from '@/lib/analytics/connections';
import type { AnalyticsStatus } from '@/app/api/analytics/status/route';

export const dynamic = 'force-dynamic';

async function loadStatus(): Promise<AnalyticsStatus> {
  const userId = await requireUserId();

  const notionConnection = await findAnalyticsNotionConnection(userId);
  const googleConnections = await googleConnectionsCollection();
  const googleConnection = await googleConnections.findOne({ userId });
  const analyticsConfigs = await analyticsConfigCollection();
  const analyticsConfig = await analyticsConfigs.findOne({ userId });

  return {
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
}

export default async function AnalyticsPage() {
  const status = await loadStatus();

  return (
    <>
      <div className="topbar">
        <span className="brand">
          <Link className="muted" href="/">
            Notion Integration
          </Link>{' '}
          / Analytics
        </span>
        <LogoutButton />
      </div>

      <div className="container">
        <h1>Notion Analytics</h1>
        <p className="muted">
          Sync Google Analytics 4 active-user metrics into a Notion database for native charting.
          Complete each step below — the sync then runs hourly, on demand, and from the Notion
          control panel.
        </p>

        <AnalyticsDashboard initialStatus={status} />
      </div>
    </>
  );
}
