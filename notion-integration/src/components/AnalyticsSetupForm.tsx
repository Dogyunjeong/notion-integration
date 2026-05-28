'use client';

import { useState } from 'react';

interface AnalyticsSetupFormProps {
  done: boolean;
  onComplete: () => void;
}

// Creates the two Notion databases under a parent page the user has shared with
// the integration. Owns the parent-page-id input and the setup request lifecycle.
export function AnalyticsSetupForm({ done, onComplete }: AnalyticsSetupFormProps) {
  const [parentPageId, setParentPageId] = useState('');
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
        body: JSON.stringify({ parentPageId: parentPageId.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Could not set up the Notion databases.');
        return;
      }
      onComplete();
    } catch {
      setError('Network error while setting up the databases.');
    } finally {
      setRunning(false);
    }
  }

  if (done) {
    return <p className="muted">Your Product Metrics and Control Panel databases are ready.</p>;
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
      <button className="btn" onClick={onSetup} disabled={running || parentPageId.trim() === ''}>
        {running ? 'Creating databases…' : 'Set up databases'}
      </button>
    </>
  );
}
