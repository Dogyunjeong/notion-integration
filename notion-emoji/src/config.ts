/**
 * Loads and validates environment configuration once at startup.
 * Fails fast with an explicit message when a required variable is missing,
 * so the service never starts in a half-configured state.
 */
import process from 'node:process';

// Load a local .env file if present. It is optional: in real deployments the
// variables come from the environment, and a missing file must not crash boot.
try {
  process.loadEnvFile();
} catch {
  // No .env file — fall back to the process environment.
}

type Config = {
  notionToken: string;
  // Optional at boot: it only arrives during the one-time webhook handshake,
  // which requires the server to already be running. Until it is set, webhook
  // signatures cannot be verified and events are rejected (see verifyWebhookSignature).
  notionWebhookToken: string | undefined;
  openaiApiKey: string;
  port: number;
};

function readRequiredEnv(key: string): string {
  const value = process.env[key];

  if (value === undefined || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }

  return value;
}

function readOptionalEnv(key: string): string | undefined {
  const value = process.env[key];

  if (value === undefined || value.trim() === '') {
    return undefined;
  }

  return value;
}

function readPort(): number {
  const rawPort = process.env.PORT;

  if (rawPort === undefined || rawPort.trim() === '') {
    return 3000;
  }

  const parsedPort = Number(rawPort);

  if (!Number.isInteger(parsedPort) || parsedPort <= 0) {
    throw new Error(`Invalid PORT value: ${rawPort}`);
  }

  return parsedPort;
}

export const config: Config = {
  notionToken: readRequiredEnv('NOTION_TOKEN'),
  notionWebhookToken: readOptionalEnv('NOTION_WEBHOOK_TOKEN'),
  openaiApiKey: readRequiredEnv('OPENAI_API_KEY'),
  port: readPort(),
};
