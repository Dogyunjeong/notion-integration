import { Client } from '@notionhq/client';
import { loadSetupConfig } from '../src/config/env';
import { buildMetricsDatabaseProperties } from '../src/notion/metrics-schema';
import {
  CONTROL_PROPERTY,
  CONTROL_ROW_NAME,
  buildControlDatabaseProperties,
} from '../src/notion/control-panel-schema';

type CreateDatabaseParams = Parameters<Client['databases']['create']>[0];
type InitialDataSourceProperties = NonNullable<CreateDatabaseParams['initial_data_source']>['properties'];

interface CreatedDatabase {
  readonly databaseId: string;
  readonly dataSourceId: string;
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

const run = async (): Promise<void> => {
  const config = loadSetupConfig();
  const notion = new Client({ auth: config.notionToken });

  const metrics = await createDatabaseWithDataSource(
    notion,
    config.notionSetupParentPageId,
    'Product Metrics',
    buildMetricsDatabaseProperties() as InitialDataSourceProperties,
  );

  const control = await createDatabaseWithDataSource(
    notion,
    config.notionSetupParentPageId,
    'Analytics Control Panel',
    buildControlDatabaseProperties() as InitialDataSourceProperties,
  );

  // Seed the single control row the webhook listens to.
  await notion.pages.create({
    parent: { type: 'data_source_id', data_source_id: control.dataSourceId },
    properties: {
      [CONTROL_PROPERTY.name]: { title: [{ text: { content: CONTROL_ROW_NAME } }] },
      [CONTROL_PROPERTY.runSyncNow]: { checkbox: false },
      [CONTROL_PROPERTY.status]: { rich_text: [{ text: { content: 'Not synced yet' } }] },
    },
  });

  console.log('\n✅ Notion databases created. Paste these into your .env:\n');
  console.log(`NOTION_METRICS_DATA_SOURCE_ID=${metrics.dataSourceId}`);
  console.log(`NOTION_CONTROL_DATA_SOURCE_ID=${control.dataSourceId}`);
  console.log('\nNext: open "Product Metrics" in Notion and add a Chart view');
  console.log('(Line; X-axis = Date by Day; Y-axis = DAU / WAU / MAU).\n');
};

run().catch((error: unknown) => {
  console.error('Setup failed:', error);
  process.exitCode = 1;
});
