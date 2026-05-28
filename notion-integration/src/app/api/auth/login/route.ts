import { NextResponse } from 'next/server';

import { parseCredentials } from '@/lib/auth/credentials';
import { verifyPassword } from '@/lib/auth/password';
import { createSession } from '@/lib/auth/session';
import { usersCollection } from '@/lib/db/collections';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const parsed = parseCredentials(await req.json().catch(() => null));
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const users = await usersCollection();
  const user = await users.findOne({ email: parsed.value.email });

  if (!user || !(await verifyPassword(parsed.value.password, user.passwordHash))) {
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  await createSession(user._id.toHexString());
  return NextResponse.json({ ok: true });
}
