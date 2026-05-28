/**
 * Shared route handlers for the Notion connection API, parameterized by product.
 * Each per-product route file is a thin re-export so emoji and analytics stay in
 * sync without duplicated logic.
 */
import type { ObjectId } from 'mongodb';
import { NextResponse } from 'next/server';

import { authUserId } from '@/lib/auth/apiAuth';
import { clearAnalyticsData } from '@/lib/analytics/reset';
import { clearEmojiData } from '@/lib/emoji/reset';
import {
  clearWebhookSecret,
  disconnectNotion,
  getConnectionStatus,
  InvalidNotionTokenError,
  saveNotionConnection,
  verifyNotionConnection,
} from '@/lib/notion/connection';
import type { Product } from '@/models/types';

// "Disconnect" is a full reset: it removes the connection, the webhook secret,
// and all the product's stored data so the user can start over.
async function resetProduct(userId: ObjectId, product: Product): Promise<void> {
  await disconnectNotion(userId, product);
  await clearWebhookSecret(product);
  if (product === 'emoji') {
    await clearEmojiData(userId);
  } else {
    await clearAnalyticsData(userId);
  }
}

async function readField(req: Request, key: string): Promise<string> {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  return typeof body?.[key] === 'string' ? (body[key] as string).trim() : '';
}

export function connectionHandlers(product: Product) {
  return {
    async GET() {
      const auth = await authUserId();
      if ('response' in auth) return auth.response;
      return NextResponse.json(await getConnectionStatus(auth.userId, product));
    },

    async POST(req: Request) {
      const auth = await authUserId();
      if ('response' in auth) return auth.response;

      const token = await readField(req, 'accessToken');
      if (!token) {
        return NextResponse.json({ error: 'Access token is required.' }, { status: 400 });
      }

      try {
        const info = await saveNotionConnection(auth.userId, product, token);
        return NextResponse.json({
          ok: true,
          workspaceName: info.workspaceName,
          botName: info.botName,
        });
      } catch (error) {
        if (error instanceof InvalidNotionTokenError) {
          return NextResponse.json({ error: error.message }, { status: 400 });
        }
        throw error;
      }
    },

    async DELETE() {
      const auth = await authUserId();
      if ('response' in auth) return auth.response;
      await resetProduct(auth.userId, product);
      return NextResponse.json({ ok: true });
    },
  };
}

export function verifyHandler(product: Product) {
  return async function POST() {
    const auth = await authUserId();
    if ('response' in auth) return auth.response;

    try {
      const result = await verifyNotionConnection(auth.userId, product);
      return NextResponse.json({ ok: true, ...result });
    } catch (error) {
      if (error instanceof InvalidNotionTokenError) {
        return NextResponse.json({ ok: false, error: error.message });
      }
      throw error;
    }
  };
}
