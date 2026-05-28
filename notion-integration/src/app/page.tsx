import { ObjectId } from 'mongodb';
import Link from 'next/link';

import { LogoutButton } from '@/components/LogoutButton';
import { getUserId } from '@/lib/auth/session';
import { usersCollection } from '@/lib/db/collections';

export const dynamic = 'force-dynamic';

async function getEmail(userId: string): Promise<string | null> {
  const users = await usersCollection();
  const user = await users.findOne({ _id: new ObjectId(userId) });
  return user?.email ?? null;
}

export default async function Home() {
  const userId = await getUserId();
  const email = userId ? await getEmail(userId) : null;

  return (
    <>
      <div className="topbar">
        <span className="brand">Notion Integration</span>
        {email ? (
          <div className="row">
            <span className="muted">{email}</span>
            <LogoutButton />
          </div>
        ) : (
          <div className="row">
            <Link className="btn ghost" href="/login">
              Log in
            </Link>
            <Link className="btn" href="/signup">
              Sign up
            </Link>
          </div>
        )}
      </div>

      <div className="container">
        <h1>Connect your Notion products</h1>
        <p className="muted">
          Two products, one place. Connect each independently — only what you need.
        </p>

        {email ? (
          <div className="grid">
            <div className="card">
              <h2>Notion Emoji</h2>
              <p>
                Type <code className="kbd">/icon-gen a red fox</code> in a Notion page and get an
                AI-generated icon, image, or cover.
              </p>
              <Link className="btn" href="/emoji">
                Open Emoji
              </Link>
            </div>
            <div className="card">
              <h2>Notion Analytics</h2>
              <p>
                Sync Google Analytics 4 active-user metrics into a Notion database for native
                charting.
              </p>
              <Link className="btn" href="/analytics">
                Open Analytics
              </Link>
            </div>
          </div>
        ) : (
          <div className="card" style={{ marginTop: 24 }}>
            <p>Log in or create an account to connect your products.</p>
            <div className="row">
              <Link className="btn" href="/signup">
                Get started
              </Link>
              <Link className="btn ghost" href="/login">
                Log in
              </Link>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
