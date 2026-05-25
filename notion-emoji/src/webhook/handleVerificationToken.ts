/**
 * Handles the one-time subscription handshake. Notion POSTs a verification_token
 * to the webhook URL; we log it so the operator can paste it into the Notion
 * Verify form and set it as NOTION_WEBHOOK_TOKEN (the HMAC signing key).
 */
export function handleVerificationToken(token: string): void {
  console.log('--- Notion webhook verification ---');
  console.log('verification_token:', token);
  console.log('Paste this into the Notion "Verify" form, then set NOTION_WEBHOOK_TOKEN to it.');
  console.log('-----------------------------------');
}
