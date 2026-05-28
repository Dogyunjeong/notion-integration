import { readFileSync } from 'node:fs';
import { BetaAnalyticsDataClient } from '@google-analytics/data';

// Server-to-server auth via a service-account key file — no interactive OAuth.
// The service-account email must be granted Viewer on the GA4 property.
export const createAnalyticsDataClient = (googleCredentialsPath: string): BetaAnalyticsDataClient => {
  return new BetaAnalyticsDataClient({ keyFilename: googleCredentialsPath });
};

// Pulls `client_email` out of the key file so startup can print exactly which
// identity needs Viewer access on the GA4 property — the fix for a
// PERMISSION_DENIED sync. Defensive: never let a malformed file break boot.
export const readServiceAccountEmail = (googleCredentialsPath: string): string => {
  try {
    const keyFile = JSON.parse(readFileSync(googleCredentialsPath, 'utf8')) as { client_email?: string };

    return keyFile.client_email ?? '(no client_email field in key file)';
  } catch {
    return '(could not read key file)';
  }
};
