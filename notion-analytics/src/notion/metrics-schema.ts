// The Product Metrics data source: one row per calendar day. "Date" is both the
// chart X-axis and the upsert key; "Day" is the required title (human label).
export const METRICS_PROPERTY = {
  day: 'Day',
  date: 'Date',
  activeUsers: 'Active Users',
  dailyActiveUsers: 'DAU',
  weeklyActiveUsers: 'WAU',
  monthlyActiveUsers: 'MAU',
  newUsers: 'New Users',
  sessions: 'Sessions',
  syncedAt: 'Synced At',
} as const;

// Property schema for creating the data source (used by the setup script).
export const buildMetricsDatabaseProperties = () => ({
  [METRICS_PROPERTY.day]: { title: {} },
  [METRICS_PROPERTY.date]: { date: {} },
  [METRICS_PROPERTY.activeUsers]: { number: {} },
  [METRICS_PROPERTY.dailyActiveUsers]: { number: {} },
  [METRICS_PROPERTY.weeklyActiveUsers]: { number: {} },
  [METRICS_PROPERTY.monthlyActiveUsers]: { number: {} },
  [METRICS_PROPERTY.newUsers]: { number: {} },
  [METRICS_PROPERTY.sessions]: { number: {} },
  [METRICS_PROPERTY.syncedAt]: { date: {} },
});
