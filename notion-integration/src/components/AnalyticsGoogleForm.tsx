'use client';

import { type FormEvent, useState } from 'react';

interface Props {
  connected: boolean;
  clientEmail: string | null;
  onSaved: () => void;
}

export function AnalyticsGoogleForm({ connected, clientEmail, onSaved }: Props) {
  const [json, setJson] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/analytics/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serviceAccountJson: json }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Could not save the service account.');
        return;
      }
      setJson('');
      onSaved();
    } catch {
      setError('Network error.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {connected && clientEmail ? (
        <div className="notice success" style={{ marginBottom: 12 }}>
          Service account connected: <code className="kbd">{clientEmail}</code>. Grant this email{' '}
          <strong>Viewer</strong> on your GA4 property (Admin → Property access management).
        </div>
      ) : (
        <p className="muted">
          Paste a Google service-account key JSON. Create one in Google Cloud (IAM → Service Accounts
          → Keys), enable the Google Analytics Data API, and grant its email Viewer on your GA4
          property.
        </p>
      )}

      {error ? <div className="notice error">{error}</div> : null}

      <form onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor="sa-json">Service account JSON</label>
          <textarea
            id="sa-json"
            className="input"
            style={{ minHeight: 120, fontFamily: 'monospace' }}
            value={json}
            onChange={(e) => setJson(e.target.value)}
            placeholder='{ "type": "service_account", "client_email": "...", "private_key": "..." }'
          />
        </div>
        <button className="btn" type="submit" disabled={saving || !json.trim()}>
          {saving ? 'Saving…' : connected ? 'Replace service account' : 'Save service account'}
        </button>
      </form>
    </>
  );
}
