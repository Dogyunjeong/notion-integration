/**
 * Runs once when the Next.js server boots (nodejs runtime only). Ensures Mongo
 * indexes exist and starts the hourly analytics sync cron on the long-running
 * host. Failures here must not crash boot.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs') {
    return;
  }

  try {
    const { ensureIndexes } = await import('@/lib/db/collections');
    await ensureIndexes();
  } catch (error) {
    console.error('[instrumentation] ensureIndexes failed:', error);
  }

  try {
    const { startAnalyticsCron } = await import('@/lib/analytics/cron-scheduler');
    startAnalyticsCron();
  } catch (error) {
    console.error('[instrumentation] startAnalyticsCron failed:', error);
  }
}
