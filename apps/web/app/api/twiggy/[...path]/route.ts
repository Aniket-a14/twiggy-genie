import { forward, problem, safePath } from '@/lib/server';

const ALLOWED = ['profile', 'addresses', 'restaurants', 'dishes', 'cart', 'orders'];

async function handler(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const path = safePath((await params).path);
  if (!path || !ALLOWED.includes(path.split('/')[0] as string)) {
    return problem(404, 'NOT_FOUND', 'Not found');
  }
  return forward(request, `/api/${path}`);
}

export { handler as DELETE, handler as GET, handler as PATCH, handler as POST };
