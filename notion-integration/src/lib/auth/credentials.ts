export interface Credentials {
  email: string;
  password: string;
}

export type CredentialsResult =
  | { ok: true; value: Credentials }
  | { ok: false; error: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

export function parseCredentials(input: unknown): CredentialsResult {
  if (typeof input !== 'object' || input === null) {
    return { ok: false, error: 'Invalid request body.' };
  }

  const { email, password } = input as Record<string, unknown>;

  if (typeof email !== 'string' || !EMAIL_PATTERN.test(email.trim())) {
    return { ok: false, error: 'Enter a valid email address.' };
  }

  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.` };
  }

  return { ok: true, value: { email: email.trim().toLowerCase(), password } };
}
