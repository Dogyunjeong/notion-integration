/**
 * Inserts an uploaded file as an image block. When `afterBlockId` is given, the
 * image is placed directly after that block (so it lands where the command was);
 * otherwise it appends to the end of the page body.
 *
 * Notion-Version 2026-03-11 dropped the legacy `after` field in favour of a
 * `position` object, so positional inserts use `position.after_block`.
 */
import type { RawNotionClient } from '@/lib/notion/rawClient';

export async function appendImageBlock(
  client: RawNotionClient,
  pageId: string,
  fileUploadId: string,
  afterBlockId?: string,
): Promise<void> {
  await client.request('PATCH', `/blocks/${pageId}/children`, {
    children: [
      {
        type: 'image',
        image: {
          type: 'file_upload',
          file_upload: { id: fileUploadId },
        },
      },
    ],
    ...(afterBlockId
      ? { position: { type: 'after_block', after_block: { id: afterBlockId } } }
      : {}),
  });
}
