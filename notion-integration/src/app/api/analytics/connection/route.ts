import { connectionHandlers } from '@/lib/notion/connectionRoutes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const handlers = connectionHandlers('analytics');
export const GET = handlers.GET;
export const POST = handlers.POST;
export const DELETE = handlers.DELETE;
