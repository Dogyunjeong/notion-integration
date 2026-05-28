import { NextResponse } from 'next/server';

import { parseCredentials } from '@/lib/auth/credentials';
import { hashPassword } from '@/lib/auth/password';
import { createSession } from '@/lib/auth/session';
import { ensureIndexes, usersCollection } from '@/lib/db/collections';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isDuplicateKey(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;
}

export async function POST(req: Request) {
  const parsed = parseCredentials(await req.json().catch(() => null));
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  await ensureIndexes();
  const users = await usersCollection();
  const passwordHash = await hashPassword(parsed.value.password);

  try {
    const result = await users.insertOne({
      email: parsed.value.email,
      passwordHash,
      createdAt: new Date(),
    });
    await createSession(result.insertedId.toHexString());
  } catch (error) {
    if (isDuplicateKey(error)) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    }
    throw error;
  }

  return NextResponse.json({ ok: true });
}
