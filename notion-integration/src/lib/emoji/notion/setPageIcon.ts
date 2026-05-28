/** Sets an uploaded file as the page's icon. */
import type { RawNotionClient } from '@/lib/notion/rawClient';

export async function setPageIcon(
  client: RawNotionClient,
  pageId: string,
  fileUploadId: string,
): Promise<void> {
  await client.request('PATCH', `/pages/${pageId}`, {
    icon: {
      type: 'file_upload',
      file_upload: { id: fileUploadId },
    },
  });
}
