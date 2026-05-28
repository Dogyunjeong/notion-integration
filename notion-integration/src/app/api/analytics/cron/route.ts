import crypto from 'node:crypto';

import { NextResponse, type NextRequest } from 'next/server';

import { runSyncForAllUsers } from '@/lib/analytics/run-all';
import { env } from '@/lib/env';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Constant-time compare so a wrong secret can't be probed byte-by-byte by timing.
const isAuthorized = (header: string | null): boolean => {
  if (header === null) {
    return false;
  }

  const expected = `Bearer ${env.cronSecret()}`;
  const expectedBytes = Buffer.from(expected);
  const actualBytes = Buffer.from(header);

  if (expectedBytes.length !== actualBytes.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBytes, actualBytes);
};

export async function POST(req: NextRequest) {
  if (!isAuthorized(req.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  await runSyncForAllUsers();

  return NextResponse.json({ ok: true });
}
