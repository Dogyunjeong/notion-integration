/**
 * Parses + validates a Google service-account key JSON (the file downloaded from
 * Google Cloud). Used to extract the credentials for the GA Data client and the
 * client_email shown in the UI so the user knows which identity to grant Viewer
 * access on their GA4 property.
 */
export interface ServiceAccount {
  clientEmail: string;
  privateKey: string;
  projectId?: string;
}

export class InvalidServiceAccountError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidServiceAccountError';
  }
}

export function parseServiceAccount(jsonText: string): ServiceAccount {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new InvalidServiceAccountError('Service account must be valid JSON.');
  }

  const record = (parsed ?? {}) as Record<string, unknown>;
  const clientEmail = record.client_email;
  const privateKey = record.private_key;

  if (typeof clientEmail !== 'string' || typeof privateKey !== 'string') {
    throw new InvalidServiceAccountError(
      'Not a Google service-account key: missing client_email or private_key.',
    );
  }

  return {
    clientEmail,
    privateKey,
    projectId: typeof record.project_id === 'string' ? record.project_id : undefined,
  };
}
