import { BetaAnalyticsDataClient } from '@google-analytics/data';

import { parseServiceAccount } from './serviceAccount';

// Server-to-server GA auth via a user-submitted service-account key (stored
// encrypted, decrypted per call). The service-account email must be granted
// Viewer on the GA4 property. Credentials are passed inline (never written to
// disk) so this works in a multi-tenant deployment.
export const createAnalyticsDataClient = (serviceAccountJson: string): BetaAnalyticsDataClient => {
  const { clientEmail, privateKey, projectId } = parseServiceAccount(serviceAccountJson);

  return new BetaAnalyticsDataClient({
    credentials: { client_email: clientEmail, private_key: privateKey },
    projectId,
  });
};
