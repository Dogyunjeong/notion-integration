import { ObjectId } from 'mongodb';
import Link from 'next/link';

import { EmojiTestForm } from '@/components/EmojiTestForm';
import { LogoutButton } from '@/components/LogoutButton';
import { NotionConnectionPanel } from '@/components/NotionConnectionPanel';
import { requireUserId } from '@/lib/auth/session';
import { notionConnectionsCollection } from '@/lib/db/collections';
import { getEmojiConfigStatus } from '@/lib/emoji/config';

export const dynamic = 'force-dynamic';

async function isConnected(userId: ObjectId): Promise<boolean> {
  const connections = await notionConnectionsCollection();
  return (await connections.findOne({ userId, product: 'emoji' })) !== null;
}

const COMMANDS: { command: string; effect: string }[] = [
  { command: '/page-icon-gen a smiling sun', effect: 'Generates and sets the page icon.' },
  { command: '/icon-gen a red fox', effect: 'Generates an icon and appends it as an image block.' },
  { command: '/image-gen a cozy reading nook', effect: 'Generates a detailed illustration block.' },
  { command: '/thumbnail-gen mountain sunrise', effect: 'Generates and sets the page cover banner.' },
];

export default async function EmojiPage() {
  const userId = await requireUserId();
  const [connected, config] = await Promise.all([isConnected(userId), getEmojiConfigStatus()]);

  return (
    <>
      <div className="topbar">
        <span className="brand">
          <Link href="/">Notion Integration</Link> / Emoji
        </span>
        <LogoutButton />
      </div>

      <div className="container">
        <h1>Notion Emoji</h1>
        <p className="muted">
          Type a slash-command in any Notion page and get an AI-generated icon, image, or cover.
        </p>

        <div className="card" style={{ marginTop: 24 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0 }}>Setup</h2>
            <Link className="btn ghost" href="/emoji/settings">
              Manage settings
            </Link>
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <span className={config.hasOpenAiKey ? 'badge ok' : 'badge off'}>
              OpenAI key {config.hasOpenAiKey ? 'set' : 'not set'}
            </span>
          </div>
        </div>

        <div style={{ marginTop: 20 }}>
          <NotionConnectionPanel product="emoji" />
        </div>

        <div className="card" style={{ marginTop: 20 }}>
          <h2>Commands</h2>
          <p>Type any of these on their own line, followed by a description:</p>
          <table className="metrics">
            <thead>
              <tr>
                <th>Command</th>
                <th>What it does</th>
              </tr>
            </thead>
            <tbody>
              {COMMANDS.map((item) => (
                <tr key={item.command}>
                  <td>
                    <code className="kbd">{item.command}</code>
                  </td>
                  <td className="muted">{item.effect}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {connected ? (
          <div className="card" style={{ marginTop: 20 }}>
            <h2>Test a page</h2>
            <p>Paste a Notion page ID to run the commands on it right now.</p>
            <EmojiTestForm />
          </div>
        ) : null}
      </div>
    </>
  );
}
