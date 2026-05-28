/**
 * Central, lazy reader for environment configuration. Values are read on demand
 * (not at import time) so a route that only needs analytics secrets does not
 * crash because an emoji secret is missing.
 */

function required(key: string): string {
  const value = process.env[key];
  if (value === undefined || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function optional(key: string): string | undefined {
  const value = process.env[key];
  if (value === undefined || value.trim() === '') {
    return undefined;
  }
  return value;
}

export const env = {
  mongoUri: (): string => required('MONGODB_URI'),
  mongoDb: (): string => process.env.MONGODB_DB?.trim() || 'notion_integration',
  appBaseUrl: (): string => process.env.APP_BASE_URL?.trim() || 'http://localhost:3000',

  sessionSecret: (): string => required('SESSION_SECRET'),
  fieldEncryptionKey: (): string => required('FIELD_ENCRYPTION_KEY'),

  openaiApiKey: (): string => required('OPENAI_API_KEY'),
  openaiApiKeyOptional: (): string | undefined => optional('OPENAI_API_KEY'),

  cronSecret: (): string => required('ANALYTICS_CRON_SECRET'),
};
