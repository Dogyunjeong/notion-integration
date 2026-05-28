/**
 * Per-request @notionhq/client used by the analytics product (data-source
 * queries + page create/update). The token is the per-workspace access token
 * from the stored connection.
 */
import { Client } from '@notionhq/client';

export function createNotionSdkClient(token: string): Client {
  return new Client({ auth: token });
}
