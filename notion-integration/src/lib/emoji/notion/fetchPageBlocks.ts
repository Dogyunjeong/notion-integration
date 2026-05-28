/**
 * Fetches every top-level block of a page, following pagination.
 * The page.content_updated webhook gives us only a page id, so we re-read the
 * blocks here to find any command lines the user typed.
 *
 * Note: only top-level blocks are read. Commands nested inside toggles, columns,
 * or other container blocks are out of scope.
 */
import type { RawNotionClient } from '@/lib/notion/rawClient';

export type RichText = {
  plain_text: string;
};

// A block's text lives under a property named after block.type
// (e.g. paragraph, heading_1, to_do, callout). The index signature lets
// parseCommand read that property generically across all such block types.
export type NotionBlock = {
  id: string;
  type: string;
  [key: string]: unknown;
};

type BlockChildrenResponse = {
  results: NotionBlock[];
  next_cursor: string | null;
  has_more: boolean;
};

export async function fetchPageBlocks(
  client: RawNotionClient,
  pageId: string,
): Promise<NotionBlock[]> {
  const blocks: NotionBlock[] = [];
  let cursor: string | null = null;
  let hasMore = true;

  while (hasMore) {
    const query: string = cursor === null ? '' : `?start_cursor=${cursor}`;
    const page: BlockChildrenResponse = await client.request<BlockChildrenResponse>(
      'GET',
      `/blocks/${pageId}/children${query}`,
    );

    blocks.push(...page.results);
    hasMore = page.has_more;
    cursor = page.next_cursor;
  }

  return blocks;
}
