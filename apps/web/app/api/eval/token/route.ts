import { passThrough } from '@/lib/server';

export const POST = (request: Request) => passThrough(request, '/api/eval/token');
