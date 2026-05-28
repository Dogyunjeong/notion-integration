/** Sets an uploaded file as the page's cover banner. */
import { notionRequest } from './notionClient.js';

export async function setPageCover(pageId: string, fileUploadId: string): Promise<void> {
  await notionRequest('PATCH', `/pages/${pageId}`, {
    cover: {
      type: 'file_upload',
      file_upload: { id: fileUploadId },
    },
  });
}
