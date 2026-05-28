import { describe, it, expect } from 'vitest';
import { buildMetricsPageProperties } from '@/lib/analytics/build-metrics-page-properties';
import { METRICS_PROPERTY } from '@/lib/analytics/metrics-schema';
import type { ActiveUsersByDate } from '@/lib/analytics/metrics-row';

const sampleRow: ActiveUsersByDate = {
  date: '2026-05-20',
  activeUsers: 1200,
  dailyActiveUsers: 1200,
  weeklyActiveUsers: 5400,
  monthlyActiveUsers: 18000,
  newUsers: 240,
  sessions: 2600,
};

describe('buildMetricsPageProperties', () => {
  it('maps a GA4 row to Notion property payloads keyed by the schema names', () => {
    const properties = buildMetricsPageProperties(sampleRow, '2026-05-24T00:00:00.000Z') as Record<string, any>;

    expect(properties[METRICS_PROPERTY.day].title[0].text.content).toBe('2026-05-20');
    expect(properties[METRICS_PROPERTY.date].date.start).toBe('2026-05-20');
    expect(properties[METRICS_PROPERTY.activeUsers].number).toBe(1200);
    expect(properties[METRICS_PROPERTY.dailyActiveUsers].number).toBe(1200);
    expect(properties[METRICS_PROPERTY.weeklyActiveUsers].number).toBe(5400);
    expect(properties[METRICS_PROPERTY.monthlyActiveUsers].number).toBe(18000);
    expect(properties[METRICS_PROPERTY.newUsers].number).toBe(240);
    expect(properties[METRICS_PROPERTY.sessions].number).toBe(2600);
    expect(properties[METRICS_PROPERTY.syncedAt].date.start).toBe('2026-05-24T00:00:00.000Z');
  });
});
