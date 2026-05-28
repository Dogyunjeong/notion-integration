/**
 * Uploads PNG bytes to Notion via the two-step File Upload API and returns the
 * file upload id. The caller must attach it (as icon or image block) within one
 * hour, or Notion archives the upload.
 */
import type { RawNotionClient } from '@/lib/notion/rawClient';

type CreateFileUploadResponse = {
  id: string;
};

const FILENAME = 'generated-image.png';
const CONTENT_TYPE = 'image/png';

export async function uploadImageToNotion(
  client: RawNotionClient,
  image: Buffer,
): Promise<string> {
  const created = await client.request<CreateFileUploadResponse>('POST', '/file_uploads', {
    filename: FILENAME,
    content_type: CONTENT_TYPE,
  });

  await client.sendFileUpload(created.id, image, FILENAME, CONTENT_TYPE);

  return created.id;
}
