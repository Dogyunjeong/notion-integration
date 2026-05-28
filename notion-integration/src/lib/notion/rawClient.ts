/**
 * Per-request raw Notion REST client used by the emoji product. We use raw fetch
 * (not the SDK) because the File Upload API and file_upload-typed icons/covers
 * require API version 2026-03-11, which the SDK typings do not model. The token
 * is per-workspace, so a client is created per request from the stored token.
 */
const NOTION_BASE_URL = 'https://api.notion.com/v1';
const NOTION_VERSION = '2026-03-11';

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export interface RawNotionClient {
  request<T>(method: Method, path: string, body?: unknown): Promise<T>;
  sendFileUpload(
    fileUploadId: string,
    contents: Buffer,
    filename: string,
    contentType: string,
  ): Promise<void>;
}

function authHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    'Notion-Version': NOTION_VERSION,
  };
}

async function throwIfNotOk(response: Response): Promise<void> {
  if (response.ok) {
    return;
  }
  throw new Error(`Notion API ${response.status}: ${await response.text()}`);
}

export function createRawNotionClient(token: string): RawNotionClient {
  return {
    async request<T>(method: Method, path: string, body?: unknown): Promise<T> {
      const response = await fetch(`${NOTION_BASE_URL}${path}`, {
        method,
        headers: { ...authHeaders(token), 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      await throwIfNotOk(response);
      return (await response.json()) as T;
    },

    async sendFileUpload(
      fileUploadId: string,
      contents: Buffer,
      filename: string,
      contentType: string,
    ): Promise<void> {
      const form = new FormData();
      form.append('file', new Blob([new Uint8Array(contents)], { type: contentType }), filename);

      const response = await fetch(`${NOTION_BASE_URL}/file_uploads/${fileUploadId}/send`, {
        method: 'POST',
        headers: authHeaders(token),
        body: form,
      });
      await throwIfNotOk(response);
    },
  };
}
