'use client';

import { useState } from 'react';

interface SyncResult {
  syncedDayCount: number;
  createdCount: number;
  updatedCount: number;
  unchangedCount: number;
}

interface AnalyticsSyncPanelProps {
  ready: boolean;
  lastSyncedAt: string | null;
  lastSyncStatus: string | null;
  onSynced: () => void;
}

const formatTimestamp = (iso: string | null): string => {
  if (iso === null) {
    return 'Never';
  }

  return new Date(iso).toLocaleString();
};

// The manual "Sync now" trigger plus the last-run summary. Shows the per-run
// counts returned by the API and surfaces the persisted last-sync status.
export function AnalyticsSyncPanel({ ready, lastSyncedAt, lastSyncStatus, onSynced }: AnalyticsSyncPanelProps) {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SyncResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSync() {
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/analytics/sync', { method: 'POST' });
      const data = (await res.json().catch(() => ({}))) as Partial<SyncResult> & { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Sync failed.');
        return;
      }
      setResult({
        syncedDayCount: data.syncedDayCount ?? 0,
        createdCount: data.createdCount ?? 0,
        updatedCount: data.updatedCount ?? 0,
        unchangedCount: data.unchangedCount ?? 0,
      });
      onSynced();
    } catch {
      setError('Network error while running the sync.');
    } finally {
      setRunning(false);
    }
  }

  return (
    <>
      {error ? <div className="notice error">{error}</div> : null}
      {result ? (
        <div className="notice success">
          Synced {result.syncedDayCount} day(s): {result.createdCount} new, {result.updatedCount}{' '}
          updated, {result.unchangedCount} unchanged.
        </div>
      ) : null}

      <button className="btn" onClick={onSync} disabled={!ready || running}>
        {running ? 'Syncing…' : 'Sync now'}
      </button>

      <div className="section">
        <p className="muted" style={{ margin: 0 }}>
          Last synced: {formatTimestamp(lastSyncedAt)}
        </p>
        {lastSyncStatus ? (
          <p className="muted" style={{ margin: '4px 0 0' }}>
            Status: {lastSyncStatus}
          </p>
        ) : null}
      </div>
    </>
  );
}
