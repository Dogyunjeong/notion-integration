import { webhookSecretHandler } from '@/lib/notion/connectionRoutes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = webhookSecretHandler('analytics');
