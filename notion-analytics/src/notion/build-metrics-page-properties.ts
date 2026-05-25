import type { ActiveUsersByDate } from '../domain/metrics-row';
import type { NotionPageProperties } from './notion-page-properties';
import { METRICS_PROPERTY } from './metrics-schema';

// Pure mapping from a GA4 metrics row to a Notion page "properties" payload.
// Kept side-effect free so it can be unit-tested without any network access.
export const buildMetricsPageProperties = (
  metricsRow: ActiveUsersByDate,
  syncedAtIso: string,
): NotionPageProperties => {
  return {
    [METRICS_PROPERTY.day]: { title: [{ text: { content: metricsRow.date } }] },
    [METRICS_PROPERTY.date]: { date: { start: metricsRow.date } },
    [METRICS_PROPERTY.activeUsers]: { number: metricsRow.activeUsers },
    [METRICS_PROPERTY.dailyActiveUsers]: { number: metricsRow.dailyActiveUsers },
    [METRICS_PROPERTY.weeklyActiveUsers]: { number: metricsRow.weeklyActiveUsers },
    [METRICS_PROPERTY.monthlyActiveUsers]: { number: metricsRow.monthlyActiveUsers },
    [METRICS_PROPERTY.newUsers]: { number: metricsRow.newUsers },
    [METRICS_PROPERTY.sessions]: { number: metricsRow.sessions },
    [METRICS_PROPERTY.syncedAt]: { date: { start: syncedAtIso } },
  };
};
