'use client';

import { type FormEvent, useState } from 'react';

type Status = { kind: 'idle' } | { kind: 'success' } | { kind: 'error'; message: string };

export function EmojiTestForm() {
  const [pageId, setPageId] = useState('');
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setStatus({ kind: 'idle' });
    setLoading(true);
    try {
      const res = await fetch('/api/emoji/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pageId }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };

      if (!res.ok) {
        setStatus({ kind: 'error', message: data.error ?? 'Something went wrong.' });
        return;
      }

      setStatus({ kind: 'success' });
    } catch {
      setStatus({ kind: 'error', message: 'Network error. Please try again.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      {status.kind === 'success' ? (
        <div className="notice success">Page processed. Check your Notion page.</div>
      ) : null}
      {status.kind === 'error' ? <div className="notice error">{status.message}</div> : null}

      <div className="field">
        <label htmlFor="pageId">Notion page ID</label>
        <input
          id="pageId"
          className="input"
          type="text"
          value={pageId}
          onChange={(e) => setPageId(e.target.value)}
          placeholder="e.g. 1a2b3c4d-5e6f-7081-9a2b-3c4d5e6f7081"
          required
        />
      </div>
      <button className="btn" type="submit" disabled={loading}>
        {loading ? 'Processing…' : 'Run on this page'}
      </button>
    </form>
  );
}
