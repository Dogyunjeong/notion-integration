import 'dotenv/config';
import { existsSync } from 'node:fs';

const readRequiredEnv = (name: string): string => {
  const value = process.env[name];

  if (value === undefined || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${name}. Copy .env.example to .env and fill it in.`);
  }

  return value.trim();
};

const readOptionalEnv = (name: string): string | undefined => {
  const value = process.env[name];

  if (value === undefined || value.trim() === '') {
    return undefined;
  }

  return value.trim();
};

const readPositiveIntEnv = (name: string, fallback: number): number => {
  const raw = readOptionalEnv(name);

  if (raw === undefined) {
    return fallback;
  }

  const parsed = Number.parseInt(raw, 10);

  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`Environment variable ${name} must be a positive integer, received: ${raw}`);
  }

  return parsed;
};

// The Google client reads the key file lazily and surfaces a missing file as an
// uncatchable floating rejection — so we assert it exists up front, failing fast
// with a clear message instead of crashing mid-sync.
const readExistingFilePathEnv = (name: string): string => {
  const filePath = readRequiredEnv(name);

  if (!existsSync(filePath)) {
    throw new Error(`Environment variable ${name} points to a file that does not exist: ${filePath}`);
  }

  return filePath;
};

export interface ServiceConfig {
  readonly ga4PropertyId: string;
  readonly googleCredentialsPath: string;
  readonly notionToken: string;
  readonly notionMetricsDataSourceId: string;
  readonly notionControlDataSourceId: string;
  // Optional on purpose: the server must boot WITHOUT it so it can receive the
  // one-time verification handshake that reveals the token in the first place.
  readonly notionWebhookSecret: string | undefined;
  readonly port: number;
  readonly syncLookbackDays: number;
}

export const loadServiceConfig = (): ServiceConfig => {
  return {
    ga4PropertyId: readRequiredEnv('GA4_PROPERTY_ID'),
    googleCredentialsPath: readExistingFilePathEnv('GOOGLE_APPLICATION_CREDENTIALS'),
    notionToken: readRequiredEnv('NOTION_TOKEN'),
    notionMetricsDataSourceId: readRequiredEnv('NOTION_METRICS_DATA_SOURCE_ID'),
    notionControlDataSourceId: readRequiredEnv('NOTION_CONTROL_DATA_SOURCE_ID'),
    notionWebhookSecret: readOptionalEnv('NOTION_WEBHOOK_SECRET'),
    port: readPositiveIntEnv('PORT', 3000),
    syncLookbackDays: readPositiveIntEnv('SYNC_LOOKBACK_DAYS', 30),
  };
};

export interface SetupConfig {
  readonly notionToken: string;
  readonly notionSetupParentPageId: string;
}

export const loadSetupConfig = (): SetupConfig => {
  return {
    notionToken: readRequiredEnv('NOTION_TOKEN'),
    notionSetupParentPageId: readRequiredEnv('NOTION_SETUP_PARENT_PAGE_ID'),
  };
};
