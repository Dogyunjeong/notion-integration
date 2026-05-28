/**
 * Creates the Notion metrics database (with a data source) the analytics sync
 * writes to, under a parent page the user has shared with the integration.
 * Returns the ids so the API route can store them on the user's analyticsConfig.
 * The control panel lives in the app (MongoDB + dashboard), not in Notion.
 */
import type { Client } from '@notionhq/client';

import { createNotionSdkClient } from '@/lib/notion/sdkClient';

import { buildMetricsDatabaseProperties } from './metrics-schema';

type CreateDatabaseParams = Parameters<Client['databases']['create']>[0];
type InitialDataSourceProperties = NonNullable<CreateDatabaseParams['initial_data_source']>['properties'];

interface CreatedDatabase {
  readonly databaseId: string;
  readonly dataSourceId: string;
}

export interface AnalyticsDatabaseNames {
  readonly metricsDbName: string;
}

export interface AnalyticsDatabaseIds {
  readonly metricsDataSourceId: string;
  readonly metricsDatabaseId: string;
  readonly metricsDbName: string;
}

const createDatabaseWithDataSource = async (
  notion: Client,
  parentPageId: string,
  databaseTitle: string,
  properties: InitialDataSourceProperties,
): Promise<CreatedDatabase> => {
  const database = await notion.databases.create({
    parent: { type: 'page_id', page_id: parentPageId },
    title: [{ text: { content: databaseTitle } }],
    initial_data_source: { properties },
  });

  if (!('data_sources' in database)) {
    throw new Error(`Notion returned a partial database for "${databaseTitle}"; cannot read its data source.`);
  }

  const dataSource = database.data_sources[0];

  if (dataSource === undefined) {
    throw new Error(`Notion returned no data source for database "${databaseTitle}".`);
  }

  return { databaseId: database.id, dataSourceId: dataSource.id };
};

export const setupAnalyticsDatabases = async (
  notionToken: string,
  parentPageId: string,
  names: AnalyticsDatabaseNames,
): Promise<AnalyticsDatabaseIds> => {
  const notion = createNotionSdkClient(notionToken);

  const metrics = await createDatabaseWithDataSource(
    notion,
    parentPageId,
    names.metricsDbName,
    buildMetricsDatabaseProperties() as InitialDataSourceProperties,
  );

  return {
    metricsDataSourceId: metrics.dataSourceId,
    metricsDatabaseId: metrics.databaseId,
    metricsDbName: names.metricsDbName,
  };
};
