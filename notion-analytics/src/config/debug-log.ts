// Verbose, per-step logging for diagnosing sync issues (e.g. which GA4 property
// was queried right before a PERMISSION_DENIED). Off by default so normal runs
// stay quiet; turn it on with DEBUG=true (or DEBUG=1) in the environment.
const isDebugEnabled = process.env.DEBUG === 'true' || process.env.DEBUG === '1';

export const debugLog = (message: string, details?: Record<string, unknown>): void => {
  if (!isDebugEnabled) {
    return;
  }

  if (details === undefined) {
    console.log(`[debug] ${message}`);
    return;
  }

  console.log(`[debug] ${message}`, details);
};
