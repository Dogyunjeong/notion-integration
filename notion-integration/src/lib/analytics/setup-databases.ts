/**
 * Creates the two Notion databases (each with a data source) the analytics sync
 * writes to, under a parent page the user has shared with the integration. Ported
 * from the original setup-notion-databases script, but it returns the ids instead
 * of printing them so the API route can store them on the user's analyticsConfig.
 */
import type { Client } from '@notionhq/client';

import { createNotionSdkClient } from '@/lib/notion/sdkClient';

import { buildMetricsDatabaseProperties } from './metrics-schema';
import {
  CONTROL_PROPERTY,
  CONTROL_ROW_NAME,
  buildControlDatabaseProperties,
} from './control-panel-schema';

type CreateDatabaseParams = Parameters<Client['databases']['create']>[0];
type InitialDataSourceProperties = NonNullable<CreateDatabaseParams['initial_data_source']>['properties'];

interface CreatedDatabase {
  readonly databaseId: string;
  readonly dataSourceId: string;
}

export interface AnalyticsDatabaseIds {
  readonly metricsDataSourceId: string;
  readonly controlDataSourceId: string;
  readonly controlPageId?: string;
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

const seedControlRow = async (notion: Client, controlDataSourceId: string): Promise<string | undefined> => {
  const page = await notion.pages.create({
    parent: { type: 'data_source_id', data_source_id: controlDataSourceId },
    properties: {
      [CONTROL_PROPERTY.name]: { title: [{ text: { content: CONTROL_ROW_NAME } }] },
      [CONTROL_PROPERTY.runSyncNow]: { checkbox: false },
      [CONTROL_PROPERTY.status]: { rich_text: [{ text: { content: 'Not synced yet' } }] },
    },
  });

  return page.id;
};

export const setupAnalyticsDatabases = async (
  notionToken: string,
  parentPageId: string,
): Promise<AnalyticsDatabaseIds> => {
  const notion = createNotionSdkClient(notionToken);

  const metrics = await createDatabaseWithDataSource(
    notion,
    parentPageId,
    'Product Metrics',
    buildMetricsDatabaseProperties() as InitialDataSourceProperties,
  );

  const control = await createDatabaseWithDataSource(
    notion,
    parentPageId,
    'Analytics Control Panel',
    buildControlDatabaseProperties() as InitialDataSourceProperties,
  );

  // Seed the single control row the webhook listens to.
  const controlPageId = await seedControlRow(notion, control.dataSourceId);

  return {
    metricsDataSourceId: metrics.dataSourceId,
    controlDataSourceId: control.dataSourceId,
    controlPageId,
  };
};
