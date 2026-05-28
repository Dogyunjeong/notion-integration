/**
 * Pure session-token sign/verify. No next/headers import so it is safe to use
 * from middleware (edge runtime) as well as from route handlers.
 */
import { SignJWT, jwtVerify } from 'jose';

import { env } from '@/lib/env';

const ALG = 'HS256';
export const SESSION_COOKIE = 'session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

function secretKey(): Uint8Array {
  return new TextEncoder().encode(env.sessionSecret());
}

export async function signSession(userId: string): Promise<string> {
  return new SignJWT({ userId })
    .setProtectedHeader({ alg: ALG })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(secretKey());
}

export async function verifySession(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    return typeof payload.userId === 'string' ? payload.userId : null;
  } catch {
    return null;
  }
}
