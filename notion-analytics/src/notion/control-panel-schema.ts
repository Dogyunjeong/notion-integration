// The Control Panel data source: a single row that acts as an in-Notion remote
// control. Toggling "Run sync now" fires the webhook that triggers a sync.
export const CONTROL_PROPERTY = {
  name: 'Name',
  runSyncNow: 'Run sync now',
  lastSyncedAt: 'Last synced at',
  status: 'Status',
} as const;

export const CONTROL_ROW_NAME = 'Analytics Sync';

// Property schema for creating the data source (used by the setup script).
export const buildControlDatabaseProperties = () => ({
  [CONTROL_PROPERTY.name]: { title: {} },
  [CONTROL_PROPERTY.runSyncNow]: { checkbox: {} },
  [CONTROL_PROPERTY.lastSyncedAt]: { date: {} },
  [CONTROL_PROPERTY.status]: { rich_text: {} },
});
