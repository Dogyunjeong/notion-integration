'use client';

import { AnalyticsSyncHistory } from '@/components/AnalyticsSyncHistory';
import { AnalyticsSyncPanel } from '@/components/AnalyticsSyncPanel';
import type { AnalyticsStatus } from '@/app/api/analytics/status/route';

function notionDbUrl(id: string | null): string | null {
  return id ? `https://www.notion.so/${id.replace(/-/g, '')}` : null;
}

function DbRow({ label, name, id }: { label: string; name: string | null; id: string | null }) {
  const url = notionDbUrl(id);
  return (
    <tr>
      <th>{label}</th>
      <td>
        {name ?? '—'}
        {url ? (
          <>
            {' · '}
            <a href={url} target="_blank" rel="noreferrer">
              Open in Notion
            </a>
          </>
        ) : null}
      </td>
    </tr>
  );
}

interface Props {
  status: AnalyticsStatus;
  ready: boolean;
  onSynced: () => void;
}

// The dashboard control panel: the persisted analytics config (databases,
// lookback) plus the sync status and the manual trigger — all read from our DB.
export function AnalyticsControlPanel({ status, ready, onSynced }: Props) {
  return (
    <>
      <table className="metrics">
        <tbody>
          <DbRow label="Metrics database" name={status.metricsDbName} id={status.metricsDatabaseId} />
          <tr>
            <th>Lookback</th>
            <td>{status.syncLookbackDays ?? '—'} days</td>
          </tr>
          <tr>
            <th>GA4 property</th>
            <td>{status.ga4PropertyId ?? '—'}</td>
          </tr>
        </tbody>
      </table>

      <div style={{ marginTop: 16 }}>
        <AnalyticsSyncPanel
          ready={ready}
          lastSyncedAt={status.lastSyncedAt}
          lastSyncStatus={status.lastSyncStatus}
          onSynced={onSynced}
        />
      </div>

      <AnalyticsSyncHistory />
    </>
  );
}
