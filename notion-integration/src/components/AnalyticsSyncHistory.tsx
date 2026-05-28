'use client';

import { useCallback, useEffect, useState } from 'react';

interface SyncRun {
  status: 'success' | 'error';
  trigger: 'manual' | 'cron';
  syncedDayCount: number | null;
  createdCount: number | null;
  updatedCount: number | null;
  unchangedCount: number | null;
  error: string | null;
  completedAt: string;
}

export function AnalyticsSyncHistory() {
  const [items, setItems] = useState<SyncRun[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/analytics/sync-history');
      if (res.ok) {
        const data = (await res.json()) as { items: SyncRun[] };
        setItems(data.items);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="section">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h3 style={{ margin: 0 }}>Sync history</h3>
        <button className="btn ghost" onClick={() => void load()} disabled={loading}>
          {loading ? '…' : 'Refresh'}
        </button>
      </div>

      {items.length === 0 ? (
        <p className="muted" style={{ marginTop: 12 }}>
          {loading ? 'Loading…' : 'No syncs yet.'}
        </p>
      ) : (
        <table className="metrics">
          <thead>
            <tr>
              <th>Completed</th>
              <th>Trigger</th>
              <th>Status</th>
              <th>Days</th>
              <th>New / Upd / Unch</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, i) => (
              <tr key={`${item.completedAt}-${i}`}>
                <td className="muted">{new Date(item.completedAt).toLocaleString()}</td>
                <td>{item.trigger}</td>
                <td>
                  <span
                    className={item.status === 'success' ? 'badge ok' : 'badge off'}
                    title={item.error ?? undefined}
                  >
                    {item.status}
                  </span>
                </td>
                <td>{item.syncedDayCount ?? '—'}</td>
                <td className={item.status === 'error' ? 'muted' : undefined}>
                  {item.status === 'success'
                    ? `${item.createdCount ?? 0} / ${item.updatedCount ?? 0} / ${item.unchangedCount ?? 0}`
                    : (item.error ?? '—')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
