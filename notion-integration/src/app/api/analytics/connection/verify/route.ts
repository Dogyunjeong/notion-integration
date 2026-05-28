import { verifyHandler } from '@/lib/notion/connectionRoutes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = verifyHandler('analytics');
