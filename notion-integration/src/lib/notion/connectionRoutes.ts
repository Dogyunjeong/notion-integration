/**
 * Shared route handlers for the Notion connection API, parameterized by product.
 * Each per-product route file is a thin re-export so emoji and analytics stay in
 * sync without duplicated logic.
 */
import { NextResponse } from 'next/server';

import { authUserId } from '@/lib/auth/apiAuth';
import {
  disconnectNotion,
  getConnectionStatus,
  InvalidNotionTokenError,
  saveNotionConnection,
  setConnectionWebhookSecret,
  verifyNotionConnection,
} from '@/lib/notion/connection';
import type { Product } from '@/models/types';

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
      await disconnectNotion(auth.userId, product);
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

export function webhookSecretHandler(product: Product) {
  return async function POST(req: Request) {
    const auth = await authUserId();
    if ('response' in auth) return auth.response;

    const secret = await readField(req, 'webhookSecret');
    if (!secret) {
      return NextResponse.json({ error: 'Webhook secret is required.' }, { status: 400 });
    }

    try {
      await setConnectionWebhookSecret(auth.userId, product, secret);
      return NextResponse.json({ ok: true });
    } catch (error) {
      if (error instanceof InvalidNotionTokenError) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      throw error;
    }
  };
}
