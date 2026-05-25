import BPromise from 'bluebird';
import type { Client } from '@notionhq/client';
import type { ActiveUsersByDate } from '../domain/metrics-row';
import { METRICS_PROPERTY } from './metrics-schema';
import { buildMetricsPageProperties } from './build-metrics-page-properties';

// Notion's documented average rate limit is ~3 requests/second.
const NOTION_WRITE_CONCURRENCY = 3;
const QUERY_PAGE_SIZE = 100;

// A query can surface pages plus data-source objects; derive the exact element
// type from the SDK so narrowing stays correct across SDK versions.
type DataSourceQueryResult = Awaited<ReturnType<Client['dataSources']['query']>>['results'][number];
type MetricValues = Omit<ActiveUsersByDate, 'date'>;

interface ExistingMetricsPage {
  readonly pageId: string;
  readonly values: MetricValues;
}

export interface UpsertMetricsSummary {
  readonly createdCount: number;
  readonly updatedCount: number;
  readonly unchangedCount: number;
}

// Reads a stored row's date key + current metric numbers so we can skip writes
// when nothing changed. The date is sliced to YYYY-MM-DD so a human-added time
// component can't break key matching against GA's date-only values.
const readExistingMetricsPage = (
  result: DataSourceQueryResult,
): { date: string; page: ExistingMetricsPage } | undefined => {
  if (result.object !== 'page') {
    return undefined;
  }

  if (!('properties' in result)) {
    return undefined;
  }

  const properties = result.properties;
  const dateProperty = properties[METRICS_PROPERTY.date];

  if (dateProperty?.type !== 'date') {
    return undefined;
  }

  const dateStart = dateProperty.date?.start;

  if (dateStart === undefined) {
    return undefined;
  }

  const readMetric = (name: string): number => {
    const property = properties[name];

    if (property?.type !== 'number') {
      return 0;
    }

    return property.number ?? 0;
  };

  return {
    date: dateStart.slice(0, 10),
    page: {
      pageId: result.id,
      values: {
        activeUsers: readMetric(METRICS_PROPERTY.activeUsers),
        dailyActiveUsers: readMetric(METRICS_PROPERTY.dailyActiveUsers),
        weeklyActiveUsers: readMetric(METRICS_PROPERTY.weeklyActiveUsers),
        monthlyActiveUsers: readMetric(METRICS_PROPERTY.monthlyActiveUsers),
        newUsers: readMetric(METRICS_PROPERTY.newUsers),
        sessions: readMetric(METRICS_PROPERTY.sessions),
      },
    },
  };
};

// One paginated query builds the date→existing-row index, so each metrics row
// needs at most a single write — and unchanged days need none (see below).
const queryExistingMetricsPages = async (
  notion: Client,
  metricsDataSourceId: string,
  earliestDate: string,
): Promise<Map<string, ExistingMetricsPage>> => {
  const existingByDate = new Map<string, ExistingMetricsPage>();
  let cursor: string | undefined;
  let hasMore = true;

  while (hasMore) {
    const response = await notion.dataSources.query({
      data_source_id: metricsDataSourceId,
      filter: { property: METRICS_PROPERTY.date, date: { on_or_after: earliestDate } },
      start_cursor: cursor,
      page_size: QUERY_PAGE_SIZE,
    });

    response.results.forEach((result) => {
      const existing = readExistingMetricsPage(result);

      if (existing === undefined) {
        return;
      }

      existingByDate.set(existing.date, existing.page);
    });

    hasMore = response.has_more;
    cursor = response.next_cursor ?? undefined;
  }

  return existingByDate;
};

const hasSameMetricValues = (row: ActiveUsersByDate, values: MetricValues): boolean => {
  return (
    row.activeUsers === values.activeUsers &&
    row.dailyActiveUsers === values.dailyActiveUsers &&
    row.weeklyActiveUsers === values.weeklyActiveUsers &&
    row.monthlyActiveUsers === values.monthlyActiveUsers &&
    row.newUsers === values.newUsers &&
    row.sessions === values.sessions
  );
};

export const upsertMetricsRows = async (
  notion: Client,
  metricsDataSourceId: string,
  metricsRows: ActiveUsersByDate[],
): Promise<UpsertMetricsSummary> => {
  if (metricsRows.length === 0) {
    return { createdCount: 0, updatedCount: 0, unchangedCount: 0 };
  }

  const earliestDate = metricsRows.map((row) => row.date).sort()[0] ?? '';
  const existingByDate = await queryExistingMetricsPages(notion, metricsDataSourceId, earliestDate);
  const syncedAtIso = new Date().toISOString();

  const outcomes = await BPromise.map(
    metricsRows,
    async (metricsRow): Promise<'created' | 'updated' | 'unchanged'> => {
      const existing = existingByDate.get(metricsRow.date);

      if (existing === undefined) {
        await notion.pages.create({
          parent: { type: 'data_source_id', data_source_id: metricsDataSourceId },
          properties: buildMetricsPageProperties(metricsRow, syncedAtIso),
        });

        return 'created';
      }

      // Skip unchanged days. Without this, every hourly run rewrites all ~30
      // rows with identical numbers — bloating page history and burning write
      // quota for no information gain. Settled days (last week) never change.
      if (hasSameMetricValues(metricsRow, existing.values)) {
        return 'unchanged';
      }

      await notion.pages.update({
        page_id: existing.pageId,
        properties: buildMetricsPageProperties(metricsRow, syncedAtIso),
      });

      return 'updated';
    },
    { concurrency: NOTION_WRITE_CONCURRENCY },
  );

  return {
    createdCount: outcomes.filter((outcome) => outcome === 'created').length,
    updatedCount: outcomes.filter((outcome) => outcome === 'updated').length,
    unchangedCount: outcomes.filter((outcome) => outcome === 'unchanged').length,
  };
};
