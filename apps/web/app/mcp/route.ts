import { passThrough } from '@/lib/server';

export const maxDuration = 60;

const handler = (request: Request) => passThrough(request, '/mcp');

export { handler as DELETE, handler as GET, handler as POST };
