/** Appends an uploaded file as an image block at the end of the page body. */
import { notionRequest } from './notionClient.js';

export async function appendImageBlock(pageId: string, fileUploadId: string): Promise<void> {
  await notionRequest('PATCH', `/blocks/${pageId}/children`, {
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
