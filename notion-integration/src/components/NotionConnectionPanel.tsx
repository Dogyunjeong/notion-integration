'use client';

import { type ReactNode, useCallback, useEffect, useState } from 'react';

import { WebhookEventsGuide } from '@/components/WebhookEventsGuide';

interface Status {
  connected: boolean;
  workspaceName: string | null;
  hasWebhookSecret: boolean;
  lastWebhookAt: string | null;
  pendingVerificationToken: string | null;
  webhookUrl: string;
}

type Notice = { kind: 'success' | 'error'; text: string };

// Notion webhook event types each product must subscribe to.
const WEBHOOK_EVENTS: Record<'emoji' | 'analytics', string[]> = {
  emoji: ['page.content_updated'],
  analytics: ['page.properties_updated'],
};

interface Props {
  product: 'emoji' | 'analytics';
  /** When true, render without the outer card (for embedding in a step card). */
  bare?: boolean;
  /** Called after a successful connect/disconnect/secret change. */
  onChange?: () => void;
}

export function NotionConnectionPanel({ product, bare = false, onChange }: Props) {
  const base = `/api/${product}/connection`;
  const [status, setStatus] = useState<Status | null>(null);
  const [token, setToken] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copyWebhookUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setNotice({ kind: 'error', text: 'Could not copy — copy it manually.' });
    }
  }

  const load = useCallback(async () => {
    const res = await fetch(base);
    if (res.ok) {
      setStatus((await res.json()) as Status);
    }
  }, [base]);

  useEffect(() => {
    void load();
  }, [load]);

  async function call(
    url: string,
    options: RequestInit,
    okText: string,
  ): Promise<Record<string, unknown> | null> {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(url, options);
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok || data.ok === false) {
        setNotice({ kind: 'error', text: (data.error as string) ?? 'Something went wrong.' });
        return null;
      }
      if (okText) {
        setNotice({ kind: 'success', text: okText });
      }
      await load();
      onChange?.();
      return data;
    } catch {
      setNotice({ kind: 'error', text: 'Network error.' });
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function connect() {
    const data = await call(
      base,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken: token }),
      },
      'Connected.',
    );
    if (data) {
      setToken('');
    }
  }

  async function verify() {
    const data = await call(`${base}/verify`, { method: 'POST' }, '');
    if (data) {
      const workspace = (data.workspaceName as string) || 'workspace';
      const bot = data.botName ? ` (${data.botName as string})` : '';
      setNotice({ kind: 'success', text: `Verified: ${workspace}${bot}` });
    }
  }

  async function saveWebhookSecret() {
    const data = await call(
      `${base}/webhook-secret`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ webhookSecret }),
      },
      'Webhook secret saved.',
    );
    if (data) {
      setWebhookSecret('');
    }
  }

  const wrap = (children: ReactNode) =>
    bare ? <>{children}</> : <div className="card">{children}</div>;

  if (!status) {
    return wrap(<p className="muted">Loading connection…</p>);
  }

  return wrap(
    <>
      {bare ? null : <h2>Notion connection</h2>}
      {notice ? <div className={`notice ${notice.kind}`}>{notice.text}</div> : null}

      {status.connected ? (
        <>
          <div className="row">
            <span className="badge ok">Connected</span>
            <span className="muted">{status.workspaceName || 'Notion workspace'}</span>
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn secondary" onClick={verify} disabled={busy}>
              Verify connection
            </button>
            <button
              className="btn ghost"
              onClick={() => void call(base, { method: 'DELETE' }, 'Disconnected.')}
              disabled={busy}
            >
              Disconnect
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="muted">
            Paste your Notion internal integration token (starts with{' '}
            <code className="kbd">ntn_</code>).
          </p>
          <div className="field">
            <label htmlFor={`${product}-token`}>Access token</label>
            <input
              id={`${product}-token`}
              className="input"
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="ntn_…"
              autoComplete="off"
            />
          </div>
          <button className="btn" onClick={connect} disabled={busy || !token.trim()}>
            Connect
          </button>
        </>
      )}

      <div className="section">
        <h3 style={{ margin: '0 0 8px' }}>Webhook</h3>

        <div className="field">
          <label htmlFor={`${product}-webhook-url`}>Webhook URL (add this in your Notion integration)</label>
          <div className="row">
            <input
              id={`${product}-webhook-url`}
              className="input"
              readOnly
              value={status.webhookUrl}
              onFocus={(e) => e.currentTarget.select()}
            />
            <button className="btn secondary" onClick={() => void copyWebhookUrl(status.webhookUrl)}>
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>

        <p className="muted" style={{ marginTop: 8 }}>
          When adding the webhook in Notion, select the events to listen to:
        </p>
        <WebhookEventsGuide requiredEvents={WEBHOOK_EVENTS[product]} />

        <div className="row" style={{ marginTop: 12 }}>
          <span className={status.hasWebhookSecret ? 'badge ok' : 'badge off'}>
            {status.hasWebhookSecret ? 'Secret saved' : 'No secret'}
          </span>
          <span className="muted">
            {status.lastWebhookAt
              ? `Last event: ${new Date(status.lastWebhookAt).toLocaleString()}`
              : 'No events received yet'}
          </span>
        </div>

        {status.pendingVerificationToken ? (
          <p className="muted" style={{ marginTop: 12 }}>
            Verification token received from Notion — paste it into Notion&apos;s “Verify” form, then
            save it here:
            <br />
            <code className="kbd">{status.pendingVerificationToken}</code>{' '}
            <button
              className="btn ghost"
              onClick={() => setWebhookSecret(status.pendingVerificationToken ?? '')}
            >
              Use
            </button>
          </p>
        ) : (
          <p className="muted" style={{ marginTop: 12 }}>
            After adding the webhook in Notion, the verification token it sends will appear here to
            save.
          </p>
        )}

        <div className="field">
          <label htmlFor={`${product}-webhook`}>Webhook secret</label>
          <input
            id={`${product}-webhook`}
            className="input"
            type="password"
            value={webhookSecret}
            onChange={(e) => setWebhookSecret(e.target.value)}
            placeholder="Verification token from Notion"
            autoComplete="off"
          />
        </div>
        <button
          className="btn secondary"
          onClick={saveWebhookSecret}
          disabled={busy || !webhookSecret.trim()}
        >
          Save webhook secret
        </button>
      </div>
    </>,
  );
}
