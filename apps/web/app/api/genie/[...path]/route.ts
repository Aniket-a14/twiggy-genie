import { forward, problem, safePath } from '@/lib/server';

/** Chat replies stream for as long as the model works. */
export const maxDuration = 60;

async function handler(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const path = safePath((await params).path);
  return path ? forward(request, `/agent/${path}`) : problem(404, 'NOT_FOUND', 'Not found');
}

export { handler as DELETE, handler as GET, handler as POST };
