import type { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';

import { requireUserId, UnauthorizedError } from '@/lib/auth/session';

export type AuthResult = { userId: ObjectId } | { response: NextResponse };

/** Resolves the current user id, or a ready-to-return 401 response. */
export async function authUserId(): Promise<AuthResult> {
  try {
    return { userId: await requireUserId() };
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return { response: NextResponse.json({ error: 'Not authenticated.' }, { status: 401 }) };
    }
    throw error;
  }
}
