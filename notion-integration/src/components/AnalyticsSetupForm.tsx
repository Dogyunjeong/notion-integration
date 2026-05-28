'use client';

import { useState } from 'react';

interface AnalyticsSetupFormProps {
  done: boolean;
  onComplete: () => void;
}

const DEFAULT_METRICS_DB_NAME = 'Product Metrics';

// Creates the Notion metrics database under a parent page the user has shared
// with the integration. Owns the parent-page-id input, the database name, and
// the setup request lifecycle.
export function AnalyticsSetupForm({ done, onComplete }: AnalyticsSetupFormProps) {
  const [parentPageId, setParentPageId] = useState('');
  const [metricsDbName, setMetricsDbName] = useState(DEFAULT_METRICS_DB_NAME);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSetup() {
    if (parentPageId.trim() === '') {
      return;
    }
    setRunning(true);
    setError(null);
    try {
      const res = await fetch('/api/analytics/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parentPageId: parentPageId.trim(),
          metricsDbName: metricsDbName.trim() || DEFAULT_METRICS_DB_NAME,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Could not set up the Notion database.');
        return;
      }
      onComplete();
    } catch {
      setError('Network error while setting up the database.');
    } finally {
      setRunning(false);
    }
  }

  if (done) {
    return <p className="muted">Your metrics database is ready.</p>;
  }

  return (
    <>
      {error ? <div className="notice error">{error}</div> : null}
      <div className="field">
        <label htmlFor="parentPageId">Notion parent page id</label>
        <input
          id="parentPageId"
          className="input"
          value={parentPageId}
          onChange={(e) => setParentPageId(e.target.value)}
          placeholder="Page you have shared with the integration"
        />
      </div>
      <div className="field">
        <label htmlFor="metricsDbName">Metrics database name</label>
        <input
          id="metricsDbName"
          className="input"
          value={metricsDbName}
          onChange={(e) => setMetricsDbName(e.target.value)}
          placeholder={DEFAULT_METRICS_DB_NAME}
        />
      </div>
      <button className="btn" onClick={onSetup} disabled={running || parentPageId.trim() === ''}>
        {running ? 'Creating database…' : 'Set up database'}
      </button>
    </>
  );
}
