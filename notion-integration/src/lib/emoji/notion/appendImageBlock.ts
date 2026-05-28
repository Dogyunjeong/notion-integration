/** Appends an uploaded file as an image block at the end of the page body. */
import type { RawNotionClient } from '@/lib/notion/rawClient';

export async function appendImageBlock(
  client: RawNotionClient,
  pageId: string,
  fileUploadId: string,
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
  });
}
