import type { ObjectId } from 'mongodb';

export type Product = 'emoji' | 'analytics';

export interface UserDoc {
  _id?: ObjectId;
  email: string;
  passwordHash: string;
  createdAt: Date;
}

/** One per (user, product). Holds the per-workspace Notion access token. */
export interface NotionConnectionDoc {
  _id?: ObjectId;
  userId: ObjectId;
  product: Product;
  workspaceId: string;
  workspaceName: string;
  workspaceIcon?: string | null;
  botId: string;
  /** Encrypted via lib/crypto/secretBox. */
  accessToken: string;
  /** When the most recent verified webhook event was received. */
  lastWebhookAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/** One per user. GA4 service-account credentials + chosen property. */
export interface GoogleConnectionDoc {
  _id?: ObjectId;
  userId: ObjectId;
  /** Service-account key JSON, encrypted via lib/crypto/secretBox. */
  serviceAccountJson: string;
  /** client_email from the key JSON; shown so the user can grant it Viewer access. */
  clientEmail: string;
  ga4PropertyId?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/** One per user. Notion data-source ids created by the analytics setup step. */
export interface AnalyticsConfigDoc {
  _id?: ObjectId;
  userId: ObjectId;
  metricsDataSourceId: string;
  metricsDatabaseId?: string;
  metricsDbName?: string;
  syncLookbackDays: number;
  lastSyncedAt?: Date | null;
  lastSyncStatus?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type SyncStatus = 'success' | 'error';
export type SyncTrigger = 'manual' | 'cron';

/** One row per analytics sync run — the control-panel history shown in the dashboard. */
export interface AnalyticsSyncRunDoc {
  _id?: ObjectId;
  userId: ObjectId;
  status: SyncStatus;
  trigger: SyncTrigger;
  syncedDayCount?: number;
  createdCount?: number;
  updatedCount?: number;
  unchangedCount?: number;
  error?: string;
  completedAt: Date;
}

/** Emoji dedup guard. _id is the Notion command block id (globally unique). */
export interface EmojiCommandClaimDoc {
  _id: string;
  userId: ObjectId;
  claimedAt: Date;
  expiresAt: Date;
}

export type EmojiGenerationStatus = 'success' | 'failed';

/** One row per emoji image generation attempt — shown as history in the dashboard. */
export interface EmojiGenerationDoc {
  _id?: ObjectId;
  userId: ObjectId;
  command: 'page-icon' | 'icon' | 'image' | 'thumbnail';
  prompt: string;
  pageId: string;
  status: EmojiGenerationStatus;
  error?: string;
  completedAt: Date;
}

/** Analytics per-user sync mutex. _id is the user id hex string. */
export interface AnalyticsSyncLockDoc {
  _id: string;
  lockedAt: Date;
  expiresAt: Date;
}

/**
 * Latest Notion webhook handshake token per product. Internal-integration
 * handshakes carry no workspace_id, so we surface this in the UI for the user to
 * paste back into Notion and save onto their connection.
 */
export interface WebhookHandshakeDoc {
  _id: Product;
  /** Encrypted via lib/crypto/secretBox. */
  verificationToken: string;
  receivedAt: Date;
}
