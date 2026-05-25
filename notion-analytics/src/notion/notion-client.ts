import { Client } from '@notionhq/client';

// SDK v5 defaults to notionVersion "2025-09-03" (the data-sources model), which
// is what this service targets — so no explicit version override is needed.
export const createNotionClient = (notionToken: string): Client => {
  return new Client({ auth: notionToken });
};
