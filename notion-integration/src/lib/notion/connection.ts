/**
 * Per-user Notion connection backed by a pasted internal-integration access
 * token (set in the UI, not env). Shared by both products. The token is
 * validated against GET /v1/users/me, which also yields the workspace_id used to
 * route webhook events. Each internal integration has its own webhook
 * subscription, so the signing secret is stored per connection.
 */
import type { ObjectId, WithId } from 'mongodb';

import { decryptSecret, encryptSecret } from '@/lib/crypto/secretBox';
import { notionConnectionsCollection, webhookHandshakesCollection } from '@/lib/db/collections';
import { env } from '@/lib/env';
import { createRawNotionClient } from '@/lib/notion/rawClient';
import type { NotionConnectionDoc, Product } from '@/models/types';

export class InvalidNotionTokenError extends Error {
  constructor(message = 'The Notion access token is invalid or lacks access.') {
    super(message);
    this.name = 'InvalidNotionTokenError';
  }
}

function isDuplicateKey(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;
}

interface NotionBotUser {
  id: string;
  name: string | null;
  bot?: { workspace_id?: string; workspace_name?: string | null };
}

export interface BotInfo {
  botId: string;
  botName: string | null;
  workspaceId: string;
  workspaceName: string | null;
}

/** Validates a token by calling /users/me and returns its bot + workspace info. */
export async function fetchBotUser(token: string): Promise<BotInfo> {
  let me: NotionBotUser;
  try {
    me = await createRawNotionClient(token).request<NotionBotUser>('GET', '/users/me');
  } catch {
    throw new InvalidNotionTokenError();
  }

  const workspaceId = me.bot?.workspace_id;
  if (!workspaceId) {
    throw new InvalidNotionTokenError('Token is not a workspace-scoped integration token.');
  }

  return {
    botId: me.id,
    botName: me.name,
    workspaceId,
    workspaceName: me.bot?.workspace_name ?? null,
  };
}

export async function saveNotionConnection(
  userId: ObjectId,
  product: Product,
  token: string,
): Promise<BotInfo> {
  const info = await fetchBotUser(token);
  const now = new Date();
  const connections = await notionConnectionsCollection();

  try {
    await connections.updateOne(
      { userId, product },
      {
        $set: {
          accessToken: encryptSecret(token),
          workspaceId: info.workspaceId,
          workspaceName: info.workspaceName ?? '',
          botId: info.botId,
          updatedAt: now,
        },
        $setOnInsert: { userId, product, createdAt: now },
      },
      { upsert: true },
    );
  } catch (error) {
    if (isDuplicateKey(error)) {
      throw new InvalidNotionTokenError(
        'This Notion workspace is already connected to another account for this product.',
      );
    }
    throw error;
  }

  return info;
}

export interface VerifyResult {
  workspaceName: string | null;
  botName: string | null;
}

/** Re-checks the stored token against Notion. Throws InvalidNotionTokenError on failure. */
export async function verifyNotionConnection(
  userId: ObjectId,
  product: Product,
): Promise<VerifyResult> {
  const connections = await notionConnectionsCollection();
  const conn = await connections.findOne({ userId, product });
  if (!conn) {
    throw new InvalidNotionTokenError('Notion is not connected.');
  }

  const info = await fetchBotUser(decryptSecret(conn.accessToken));
  return { workspaceName: info.workspaceName, botName: info.botName };
}

export async function disconnectNotion(userId: ObjectId, product: Product): Promise<void> {
  const connections = await notionConnectionsCollection();
  await connections.deleteOne({ userId, product });
}

export interface ConnectionStatus {
  connected: boolean;
  workspaceName: string | null;
  hasWebhookSecret: boolean;
  /** The verification token Notion delivered (copyable to paste into Notion's Verify form). */
  webhookSecret: string | null;
  webhookSecretReceivedAt: string | null;
  lastWebhookAt: string | null;
  /** Full public webhook URL to paste into the Notion integration. */
  webhookUrl: string;
}

export function webhookUrlFor(product: Product): string {
  return `${env.appBaseUrl().replace(/\/+$/, '')}/api/${product}/webhook`;
}

export async function getConnectionStatus(
  userId: ObjectId,
  product: Product,
): Promise<ConnectionStatus> {
  const connections = await notionConnectionsCollection();
  const conn = await connections.findOne({ userId, product });

  const handshakes = await webhookHandshakesCollection();
  const handshake = await handshakes.findOne({ _id: product });
  const webhookSecret = handshake ? decryptSecret(handshake.verificationToken) : null;

  return {
    connected: conn !== null,
    workspaceName: conn?.workspaceName ?? null,
    hasWebhookSecret: webhookSecret !== null,
    webhookSecret,
    webhookSecretReceivedAt: handshake ? handshake.receivedAt.toISOString() : null,
    lastWebhookAt: conn?.lastWebhookAt ? conn.lastWebhookAt.toISOString() : null,
    webhookUrl: webhookUrlFor(product),
  };
}

// --- webhook-side helpers ---

export async function findConnectionByWorkspace(
  product: Product,
  workspaceId: string,
): Promise<WithId<NotionConnectionDoc> | null> {
  const connections = await notionConnectionsCollection();
  return connections.findOne({ product, workspaceId });
}

export async function recordWebhookReceived(connectionId: ObjectId): Promise<void> {
  const connections = await notionConnectionsCollection();
  await connections.updateOne({ _id: connectionId }, { $set: { lastWebhookAt: new Date() } });
}

/** Stored only when Notion delivers the handshake — never set manually. */
export async function saveWebhookSecret(product: Product, token: string): Promise<void> {
  const handshakes = await webhookHandshakesCollection();
  await handshakes.updateOne(
    { _id: product },
    { $set: { verificationToken: encryptSecret(token), receivedAt: new Date() } },
    { upsert: true },
  );
}

export async function getWebhookSecret(product: Product): Promise<string | undefined> {
  const handshakes = await webhookHandshakesCollection();
  const handshake = await handshakes.findOne({ _id: product });
  return handshake ? decryptSecret(handshake.verificationToken) : undefined;
}

export async function clearWebhookSecret(product: Product): Promise<void> {
  const handshakes = await webhookHandshakesCollection();
  await handshakes.deleteOne({ _id: product });
}
