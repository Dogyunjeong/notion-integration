import type { Client } from '@notionhq/client';

// Extract the precise "properties" payload type straight from the SDK method,
// so our builders stay in lockstep with the installed SDK version without
// fragile deep imports from @notionhq/client/build/...
export type NotionPageProperties = Parameters<Client['pages']['create']>[0]['properties'];
