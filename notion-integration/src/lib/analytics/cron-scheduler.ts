/**
 * Hourly polling scheduler for the long-running local/self-hosted host. GA4 has
 * no outbound webhooks, so freshness comes from polling on a schedule.
 *
 * Started once on server boot by instrumentation.ts. It deliberately does NOT
 * import the sync code (and therefore the GA SDK): it just triggers the existing
 * /api/analytics/cron route, which runs the fan-out inside a route handler where
 * the native GA/grpc dependencies are externalized. This keeps the heavy SDK out
 * of the instrumentation bundle.
 */
import { schedule } from 'node-cron';

import { env } from '@/lib/env';

const HOURLY_CRON_EXPRESSION = '0 * * * *';

let cronStarted = false;

async function triggerCronEndpoint(): Promise<void> {
  const response = await fetch(`${env.appBaseUrl()}/api/analytics/cron`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.cronSecret()}` },
  });
  if (!response.ok) {
    console.error(`[cron] trigger failed: ${response.status} ${await response.text()}`);
  }
}

export function startAnalyticsCron(): void {
  if (cronStarted) {
    return;
  }
  cronStarted = true;

  schedule(HOURLY_CRON_EXPRESSION, () => {
    triggerCronEndpoint().catch((error) => console.error('[cron] trigger error:', error));
  });

  console.log('Analytics sync cron scheduled (hourly: 0 * * * *).');
}
