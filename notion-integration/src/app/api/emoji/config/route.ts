import { NextResponse } from 'next/server';

import { getUserId } from '@/lib/auth/session';
import { getEmojiConfigStatus, saveEmojiConfig } from '@/lib/emoji/config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  return NextResponse.json(await getEmojiConfigStatus());
}

export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const openaiApiKey = typeof body.openaiApiKey === 'string' ? body.openaiApiKey : undefined;
  await saveEmojiConfig({ openaiApiKey });

  return NextResponse.json({ ok: true });
}
