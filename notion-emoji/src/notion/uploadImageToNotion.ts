/**
 * Uploads PNG bytes to Notion via the two-step File Upload API and returns the
 * file upload id. The caller must attach it (as icon or image block) within one
 * hour, or Notion archives the upload.
 */
import { notionRequest, sendFileUploadContents } from './notionClient.js';

type CreateFileUploadResponse = {
  id: string;
};

const FILENAME = 'generated-image.png';
const CONTENT_TYPE = 'image/png';

export async function uploadImageToNotion(image: Buffer): Promise<string> {
  const created = await notionRequest<CreateFileUploadResponse>('POST', '/file_uploads', {
    filename: FILENAME,
    content_type: CONTENT_TYPE,
  });

  await sendFileUploadContents(created.id, image, FILENAME, CONTENT_TYPE);

  return created.id;
}
