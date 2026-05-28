'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';

export function EmojiSettingsForm({ hasOpenAiKey }: { hasOpenAiKey: boolean }) {
  const router = useRouter();
  const [openaiApiKey, setOpenaiApiKey] = useState('');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    setLoading(true);
    try {
      const res = await fetch('/api/emoji/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ openaiApiKey }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? 'Could not save.');
        return;
      }
      setSaved(true);
      setOpenaiApiKey('');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <h2>OpenAI</h2>
      <p className="muted">
        Used for <code className="kbd">gpt-image-2</code> generation. Stored encrypted in the
        database; the <code className="kbd">OPENAI_API_KEY</code> env var is only a fallback.
      </p>

      {saved ? <div className="notice success">Saved.</div> : null}
      {error ? <div className="notice error">{error}</div> : null}

      <div className="field">
        <label htmlFor="openaiApiKey">
          OpenAI API Key{' '}
          <span className={hasOpenAiKey ? 'badge ok' : 'badge off'}>
            {hasOpenAiKey ? 'set' : 'not set'}
          </span>
        </label>
        <input
          id="openaiApiKey"
          className="input"
          type="password"
          value={openaiApiKey}
          onChange={(e) => setOpenaiApiKey(e.target.value)}
          placeholder={hasOpenAiKey ? 'Saved — leave blank to keep' : 'sk-…'}
          autoComplete="off"
        />
      </div>

      <button className="btn" type="submit" disabled={loading}>
        {loading ? 'Saving…' : 'Save'}
      </button>
    </form>
  );
}
