/**
 * Cookie-backed session for server components and route handlers. Kept thin and
 * isolated so it can later be swapped for a managed auth service.
 */
import { cookies } from 'next/headers';
import { ObjectId } from 'mongodb';

import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, signSession, verifySession } from '@/lib/auth/jwt';

export class UnauthorizedError extends Error {
  constructor() {
    super('Not authenticated');
    this.name = 'UnauthorizedError';
  }
}

export async function createSession(userId: string): Promise<void> {
  const token = await signSession(userId);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

/** Returns the logged-in user id (hex string) or null. */
export async function getUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }
  return verifySession(token);
}

/** Returns the user id as an ObjectId, or throws UnauthorizedError. */
export async function requireUserId(): Promise<ObjectId> {
  const userId = await getUserId();
  if (!userId) {
    throw new UnauthorizedError();
  }
  return new ObjectId(userId);
}
