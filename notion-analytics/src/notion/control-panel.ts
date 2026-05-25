import { isFullPage } from '@notionhq/client';
import type { Client } from '@notionhq/client';
import { CONTROL_PROPERTY, CONTROL_ROW_NAME } from './control-panel-schema';

// The control panel holds a single row. The cron path locates it by id here;
// the webhook path already knows the id from the event's entity.id.
export const findControlPanelPageId = async (
  notion: Client,
  controlDataSourceId: string,
): Promise<string | undefined> => {
  // Match the known control row by title and confirm it's a page — never trust
  // "first result" ordering, and skip the partial/non-page objects a query can return.
  const response = await notion.dataSources.query({
    data_source_id: controlDataSourceId,
    filter: { property: CONTROL_PROPERTY.name, title: { equals: CONTROL_ROW_NAME } },
    page_size: 1,
  });

  const firstRow = response.results[0];

  if (firstRow === undefined || firstRow.object !== 'page') {
    return undefined;
  }

  return firstRow.id;
};

export const readRunSyncNowFlag = async (notion: Client, controlPageId: string): Promise<boolean> => {
  const page = await notion.pages.retrieve({ page_id: controlPageId });

  if (!isFullPage(page)) {
    return false;
  }

  const property = page.properties[CONTROL_PROPERTY.runSyncNow];

  if (property?.type !== 'checkbox') {
    return false;
  }

  return property.checkbox;
};

export interface SyncOutcome {
  readonly statusText: string;
  readonly syncedAt: string;
}

// Always resets the trigger checkbox so the next toggle is a clean edge.
export const writeSyncOutcome = async (
  notion: Client,
  controlPageId: string,
  outcome: SyncOutcome,
): Promise<void> => {
  await notion.pages.update({
    page_id: controlPageId,
    properties: {
      [CONTROL_PROPERTY.runSyncNow]: { checkbox: false },
      [CONTROL_PROPERTY.lastSyncedAt]: { date: { start: outcome.syncedAt } },
      [CONTROL_PROPERTY.status]: { rich_text: [{ text: { content: outcome.statusText } }] },
    },
  });
};
