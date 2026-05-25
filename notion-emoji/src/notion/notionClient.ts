/**
 * Thin Notion REST client. Centralizes the base URL, auth, and API version so
 * every Notion call stays consistent. We use raw fetch (not the SDK) because
 * the File Upload API and file_upload-typed icons require API version
 * 2026-03-11, which the current SDK typings do not model.
 */
import { config } from '../config.js';

const NOTION_BASE_URL = 'https://api.notion.com/v1';
const NOTION_VERSION = '2026-03-11';

function authHeaders(): Record<string, string> {
  return {
    Authorization: `Bearer ${config.notionToken}`,
    'Notion-Version': NOTION_VERSION,
  };
}

async function throwIfNotOk(response: Response): Promise<void> {
  if (response.ok) {
    return;
  }

  throw new Error(`Notion API ${response.status}: ${await response.text()}`);
}

/** Sends a JSON request to Notion and returns the parsed JSON response. */
export async function notionRequest<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
): Promise<T> {
  const response = await fetch(`${NOTION_BASE_URL}${path}`, {
    method,
    headers: {
      ...authHeaders(),
      'Content-Type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  await throwIfNotOk(response);

  return (await response.json()) as T;
}

/**
 * Uploads binary file contents to a previously created file upload.
 * This step is multipart/form-data, so it cannot reuse notionRequest.
 */
export async function sendFileUploadContents(
  fileUploadId: string,
  contents: Buffer,
  filename: string,
  contentType: string,
): Promise<void> {
  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(contents)], { type: contentType }), filename);

  const response = await fetch(`${NOTION_BASE_URL}/file_uploads/${fileUploadId}/send`, {
    method: 'POST',
    headers: authHeaders(),
    body: form,
  });

  await throwIfNotOk(response);
}
