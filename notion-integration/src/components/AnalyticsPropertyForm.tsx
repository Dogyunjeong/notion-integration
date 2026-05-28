'use client';

import { useState } from 'react';

interface Props {
  currentPropertyId: string | null;
  onSaved: () => void;
}

export function AnalyticsPropertyForm({ currentPropertyId, onSaved }: Props) {
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Once a property is saved it is fixed — to change it the user will remove the
  // Google connection (coming soon). Show it read-only with no save action.
  if (currentPropertyId) {
    return (
      <>
        <div className="field">
          <label htmlFor="ga4-property">GA4 property id</label>
          <input
            id="ga4-property"
            className="input"
            style={{ maxWidth: 280 }}
            value={currentPropertyId}
            disabled
            readOnly
          />
        </div>
        <p className="muted">
          To change the property, remove the Google connection (coming soon).
        </p>
      </>
    );
  }

  async function onSave() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/analytics/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ga4PropertyId: value.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Could not save the property id.');
        return;
      }
      onSaved();
    } catch {
      setError('Network error.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {error ? <div className="notice error">{error}</div> : null}
      <p className="muted">
        Enter the numeric GA4 property id (Admin → Property settings — not the “G-XXXX” measurement
        id).
      </p>
      <div className="row">
        <input
          className="input"
          style={{ maxWidth: 280 }}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="e.g. 123456789"
          inputMode="numeric"
        />
        <button className="btn" onClick={onSave} disabled={saving || !value.trim()}>
          {saving ? 'Saving…' : 'Save property'}
        </button>
      </div>
    </>
  );
}
