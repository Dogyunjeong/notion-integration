'use client';

import { useRouter } from 'next/navigation';
import { type ReactNode, useCallback, useEffect, useState } from 'react';

import { WebhookEventsGuide } from '@/components/WebhookEventsGuide';

interface Status {
  connected: boolean;
  workspaceName: string | null;
  hasWebhookSecret: boolean;
  webhookSecret: string | null;
  webhookSecretReceivedAt: string | null;
  lastWebhookAt: string | null;
  webhookUrl: string;
}

type Notice = { kind: 'success' | 'error'; text: string };
type CopyKey = 'url' | 'secret';

// Notion webhook event types each product must subscribe to.
const WEBHOOK_EVENTS: Record<'emoji' | 'analytics', string[]> = {
  emoji: ['page.content_updated'],
  analytics: ['page.properties_updated'],
};

interface Props {
  product: 'emoji' | 'analytics';
  /** When true, render without the outer card (for embedding in a step card). */
  bare?: boolean;
  /** When false, hide the Webhook section (e.g. analytics has no webhook). */
  webhook?: boolean;
  /** Called after a successful connect/disconnect. */
  onChange?: () => void;
}

export function NotionConnectionPanel({ product, bare = false, webhook = true, onChange }: Props) {
  const router = useRouter();
  const base = `/api/${product}/connection`;
  const [status, setStatus] = useState<Status | null>(null);
  const [token, setToken] = useState('');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<CopyKey | null>(null);
  const [polling, setPolling] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(base);
    if (res.ok) {
      setStatus((await res.json()) as Status);
    }
  }, [base]);

  useEffect(() => {
    void load();
  }, [load]);

  // Once the user copies the webhook URL (about to paste it into Notion), poll
  // until Notion's handshake delivers the verification token — then stop.
  useEffect(() => {
    if (!polling) {
      return;
    }
    if (status?.webhookSecret) {
      setPolling(false);
      return;
    }
    const interval = setInterval(() => void load(), 2500);
    const stop = setTimeout(() => setPolling(false), 60_000);
    return () => {
      clearInterval(interval);
      clearTimeout(stop);
    };
  }, [polling, status?.webhookSecret, load]);

  async function copyText(text: string, key: CopyKey) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      setNotice({ kind: 'error', text: 'Could not copy — copy it manually.' });
    }
  }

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
      // Re-render the server component so server-computed gates (e.g. the emoji
      // "Run on this page" form) reflect the new connection state immediately.
      router.refresh();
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

  async function disconnect() {
    const confirmed = window.confirm(
      'This clears the connection, the webhook secret, and all of this product’s data. Continue?',
    );
    if (!confirmed) {
      return;
    }
    await call(base, { method: 'DELETE' }, 'Disconnected and cleared.');
  }

  const wrap = (children: ReactNode) =>
    bare ? <>{children}</> : <div className="card">{children}</div>;

  if (!status) {
    return wrap(<p className="muted">Loading connection…</p>);
  }

  const capturedSecret = status.webhookSecret;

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
            <button className="btn ghost" onClick={() => void disconnect()} disabled={busy}>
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

      {webhook ? (
        <div className="section">
        <h3 style={{ margin: '0 0 8px' }}>Webhook</h3>

        <div className="field">
          <label htmlFor={`${product}-webhook-url`}>
            Webhook URL (add this in your Notion integration)
          </label>
          <div className="row">
            <input
              id={`${product}-webhook-url`}
              className="input"
              readOnly
              value={status.webhookUrl}
              onFocus={(e) => e.currentTarget.select()}
            />
            <button
              className="btn secondary"
              onClick={() => {
                void copyText(status.webhookUrl, 'url');
                setPolling(true);
              }}
            >
              {copied === 'url' ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>

        <p className="muted" style={{ marginTop: 8 }}>
          When adding the webhook in Notion, select the events to listen to:
        </p>
        <WebhookEventsGuide requiredEvents={WEBHOOK_EVENTS[product]} />

        <div className="row" style={{ marginTop: 16 }}>
          <span className={status.hasWebhookSecret ? 'badge ok' : 'badge off'}>
            {status.hasWebhookSecret ? 'Secret captured' : 'Awaiting verification'}
          </span>
          <span className="muted">
            {status.lastWebhookAt
              ? `Last event: ${new Date(status.lastWebhookAt).toLocaleString()}`
              : 'No events received yet'}
          </span>
        </div>

        {capturedSecret ? (
          <div className="field" style={{ marginTop: 12 }}>
            <label htmlFor={`${product}-webhook-secret`}>
              Verification token (paste into Notion&apos;s “Verify” form)
            </label>
            <div className="row">
              <input
                id={`${product}-webhook-secret`}
                className="input"
                readOnly
                value={capturedSecret}
                onFocus={(e) => e.currentTarget.select()}
              />
              <button className="btn secondary" onClick={() => void copyText(capturedSecret, 'secret')}>
                {copied === 'secret' ? 'Copied!' : 'Copy'}
              </button>
            </div>
            {status.webhookSecretReceivedAt ? (
              <span className="muted">
                Received {new Date(status.webhookSecretReceivedAt).toLocaleString()}
              </span>
            ) : null}
          </div>
        ) : (
          <div className="row" style={{ marginTop: 12 }}>
            <span className="muted">
              No verification token yet — add the webhook URL in Notion and it appears here
              automatically.{polling ? ' Watching…' : ''}
            </span>
            <button className="btn ghost" onClick={() => void load()} disabled={busy}>
              Load
            </button>
          </div>
        )}
        </div>
      ) : null}
    </>,
  );
}
