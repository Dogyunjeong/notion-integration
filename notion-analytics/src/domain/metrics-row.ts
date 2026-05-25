// The canonical product-metrics row: one calendar day of GA4 active-user metrics.
// It lives in the domain layer (not in google-analytics/ or notion/) because GA4
// produces it and Notion persists it — keeping it here means neither side imports
// from the other.
export interface ActiveUsersByDate {
  readonly date: string; // YYYY-MM-DD (normalized from GA4's YYYYMMDD)
  readonly activeUsers: number;
  readonly dailyActiveUsers: number; // active1DayUsers
  readonly weeklyActiveUsers: number; // active7DayUsers
  readonly monthlyActiveUsers: number; // active28DayUsers
  readonly newUsers: number;
  readonly sessions: number;
}
