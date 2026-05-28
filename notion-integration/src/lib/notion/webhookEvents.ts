/**
 * Shapes and parsing for inbound Notion webhook payloads. The handshake carries
 * a verification_token; real events carry a type, the affected entity, and the
 * workspace_id used to route the event to the right stored connection.
 */

export interface NotionWebhookEvent {
  verification_token?: string;
  type?: string;
  workspace_id?: string;
  entity?: { id: string; type: string };
}

export function parseWebhookEvent(rawBody: string): NotionWebhookEvent {
  if (rawBody.length === 0) {
    return {};
  }
  try {
    return JSON.parse(rawBody) as NotionWebhookEvent;
  } catch {
    return {};
  }
}

/** Logs the one-time handshake token so it can be pasted into Notion's Verify form. */
export function logVerificationToken(label: string, token: string): void {
  console.log(`--- Notion webhook verification (${label}) ---`);
  console.log('verification_token:', token);
  console.log('Paste this into the Notion "Verify" form, then set the matching *_WEBHOOK_SECRET.');
  console.log('------------------------------------------------');
}
