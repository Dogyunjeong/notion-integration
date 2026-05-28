import Link from 'next/link';

import { EmojiSettingsForm } from '@/components/EmojiSettingsForm';
import { LogoutButton } from '@/components/LogoutButton';
import { requireUserId } from '@/lib/auth/session';
import { getEmojiConfigStatus } from '@/lib/emoji/config';

export const dynamic = 'force-dynamic';

export default async function EmojiSettingsPage() {
  await requireUserId();
  const status = await getEmojiConfigStatus();

  return (
    <>
      <div className="topbar">
        <span className="brand">
          <Link href="/">Notion Integration</Link> / <Link href="/emoji">Emoji</Link> / Settings
        </span>
        <LogoutButton />
      </div>

      <div className="container">
        <h1>Emoji settings</h1>
        <p className="muted">
          App-level settings for the emoji product. Connect your Notion workspace on the{' '}
          <Link href="/emoji">Emoji page</Link>.
        </p>

        <div className="card" style={{ marginTop: 24 }}>
          <EmojiSettingsForm hasOpenAiKey={status.hasOpenAiKey} />
        </div>
      </div>
    </>
  );
}
