/** Sets an uploaded file as the page's icon. */
import { notionRequest } from './notionClient.js';

export async function setPageIcon(pageId: string, fileUploadId: string): Promise<void> {
  await notionRequest('PATCH', `/pages/${pageId}`, {
    icon: {
      type: 'file_upload',
      file_upload: { id: fileUploadId },
    },
  });
}
