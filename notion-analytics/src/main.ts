import { loadServiceConfig } from './config/env';
import { createAnalyticsDataClient, readServiceAccountEmail } from './google-analytics/analytics-data-client';
import { createNotionClient } from './notion/notion-client';
import type { SyncDependencies } from './sync/sync-analytics-to-notion';
import { createApp } from './server/create-app';
import { startHourlySyncCron } from './scheduler/start-hourly-sync-cron';

// Sync failures are already caught and surfaced to Notion; this is the backstop
// for stray rejections deep inside client libraries (e.g. Google auth), so a
// single bad request can never take down the webhook server or the cron loop.
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection (service staying up):', reason);
});

const main = async (): Promise<void> => {
  const config = loadServiceConfig();

  const deps: SyncDependencies = {
    analyticsDataClient: createAnalyticsDataClient(config.googleCredentialsPath),
    notion: createNotionClient(config.notionToken),
    ga4PropertyId: config.ga4PropertyId,
    metricsDataSourceId: config.notionMetricsDataSourceId,
    controlDataSourceId: config.notionControlDataSourceId,
    syncLookbackDays: config.syncLookbackDays,
  };

  const app = createApp(deps, config.notionWebhookSecret);

  app.listen(config.port, () => {
    console.log(`notion-analytics listening on http://localhost:${config.port}`);
    console.log('  webhook endpoint: POST /webhooks/notion');
    console.log(`  GA4 property: ${config.ga4PropertyId}`);
    // Printed every boot: if a sync fails with PERMISSION_DENIED, this is the
    // exact identity to grant Viewer on the GA4 property (Admin → Property
    // Access Management).
    console.log(`  GA4 service account: ${readServiceAccountEmail(config.googleCredentialsPath)}`);
  });

  // Runs one sync immediately on boot, then schedules the hourly refresh.
  startHourlySyncCron(deps);
  console.log('Sync running now, then hourly (cron: 0 * * * *).');
};

main().catch((error: unknown) => {
  console.error('Fatal startup error:', error);
  process.exitCode = 1;
});
