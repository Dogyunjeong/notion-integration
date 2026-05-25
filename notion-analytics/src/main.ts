import { loadServiceConfig } from './config/env';
import { createAnalyticsDataClient } from './google-analytics/analytics-data-client';
import { createNotionClient } from './notion/notion-client';
import { runSyncSafely, type SyncDependencies } from './sync/sync-analytics-to-notion';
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
  });

  startHourlySyncCron(deps);
  console.log('Hourly sync scheduled (cron: 0 * * * *).');

  // Sync once on boot so the dashboard always has fresh data for a demo.
  await runSyncSafely(deps, 'startup');
};

main().catch((error: unknown) => {
  console.error('Fatal startup error:', error);
  process.exitCode = 1;
});
