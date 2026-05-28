/** Sets an uploaded file as the page's cover banner. */
import type { RawNotionClient } from '@/lib/notion/rawClient';

export async function setPageCover(
  client: RawNotionClient,
  pageId: string,
  fileUploadId: string,
): Promise<void> {
  await client.request('PATCH', `/pages/${pageId}`, {
    cover: {
      type: 'file_upload',
      file_upload: { id: fileUploadId },
    },
  });
}
