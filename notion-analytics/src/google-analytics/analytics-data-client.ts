import { BetaAnalyticsDataClient } from '@google-analytics/data';

// Server-to-server auth via a service-account key file — no interactive OAuth.
// The service-account email must be granted Viewer on the GA4 property.
export const createAnalyticsDataClient = (googleCredentialsPath: string): BetaAnalyticsDataClient => {
  return new BetaAnalyticsDataClient({ keyFilename: googleCredentialsPath });
};
