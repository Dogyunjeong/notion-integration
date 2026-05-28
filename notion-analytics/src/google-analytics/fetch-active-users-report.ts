import type { BetaAnalyticsDataClient } from '@google-analytics/data';
import type { ActiveUsersByDate } from '../domain/metrics-row';
import { debugLog } from '../config/debug-log';

// Order matters: rows are mapped back by this index below.
const REPORT_METRIC_NAMES = [
  'activeUsers',
  'active1DayUsers',
  'active7DayUsers',
  'active28DayUsers',
  'newUsers',
  'sessions',
] as const;

const toNumber = (value: string | null | undefined): number => {
  const parsed = Number(value ?? '0');

  if (Number.isNaN(parsed)) {
    return 0;
  }

  return parsed;
};

// GA4's "date" dimension is reported in the PROPERTY's configured reporting
// timezone (not UTC or the server's zone), so "today" follows that zone. We use
// the value verbatim as the Notion row key, which keeps both sides consistent.
const normalizeGaDate = (gaDate: string): string => {
  return `${gaDate.slice(0, 4)}-${gaDate.slice(4, 6)}-${gaDate.slice(6, 8)}`;
};

export const fetchActiveUsersByDate = async (
  analyticsDataClient: BetaAnalyticsDataClient,
  ga4PropertyId: string,
  lookbackDays: number,
): Promise<ActiveUsersByDate[]> => {
  debugLog('GA4 runReport request', {
    property: `properties/${ga4PropertyId}`,
    startDate: `${lookbackDays}daysAgo`,
    endDate: 'today',
    metrics: REPORT_METRIC_NAMES,
  });

  const [response] = await analyticsDataClient.runReport({
    property: `properties/${ga4PropertyId}`,
    dateRanges: [{ startDate: `${lookbackDays}daysAgo`, endDate: 'today' }],
    dimensions: [{ name: 'date' }],
    metrics: REPORT_METRIC_NAMES.map((name) => ({ name })),
    orderBys: [{ dimension: { dimensionName: 'date' } }],
  });

  const rows = response.rows ?? [];

  debugLog('GA4 runReport response', {
    rowCount: rows.length,
    firstDate: rows[0]?.dimensionValues?.[0]?.value,
    lastDate: rows[rows.length - 1]?.dimensionValues?.[0]?.value,
  });

  return rows.map((row) => {
    const gaDate = row.dimensionValues?.[0]?.value ?? '';
    const metricValues = row.metricValues ?? [];

    return {
      date: normalizeGaDate(gaDate),
      activeUsers: toNumber(metricValues[0]?.value),
      dailyActiveUsers: toNumber(metricValues[1]?.value),
      weeklyActiveUsers: toNumber(metricValues[2]?.value),
      monthlyActiveUsers: toNumber(metricValues[3]?.value),
      newUsers: toNumber(metricValues[4]?.value),
      sessions: toNumber(metricValues[5]?.value),
    };
  });
};
