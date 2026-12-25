/** The browser never holds the user's token: it lives in an httpOnly cookie read only here. */
import { cookies } from 'next/headers';

export const GATEWAY_URL = process.env.GATEWAY_URL ?? 'http://127.0.0.1:8080';
export const SESSION_COOKIE = 'twiggy_session';

export const sessionToken = async () => (await cookies()).get(SESSION_COOKIE)?.value;

export const problem = (status: number, code: string, message: string) =>
  Response.json({ code, message }, { status });

/** A cookie is sent by any page that posts here, so writes must come from this site. */
export function fromThisSite(request: Request): boolean {
  if (request.method === 'GET') return true;
  const origin = request.headers.get('origin');
  return origin !== null && URL.parse(origin)?.host === request.headers.get('host');
}

/** Forwards a signed-in request to the platform and streams the answer back. */
export async function forward(request: Request, path: string): Promise<Response> {
  if (!fromThisSite(request)) return problem(403, 'FORBIDDEN', 'Request refused');
  const token = await sessionToken();
  if (!token) return problem(401, 'UNAUTHENTICATED', 'Sign in to continue');

  const hasBody = request.method !== 'GET' && request.method !== 'DELETE';
  const body = hasBody ? await request.text() : '';
  let upstream: Response;
  try {
    upstream = await fetch(`${GATEWAY_URL}${path}${new URL(request.url).search}`, {
      method: request.method,
      headers: {
        authorization: `Bearer ${token}`,
        ...(body && { 'content-type': 'application/json' }),
      },
      body: body || null,
      cache: 'no-store',
      signal: request.signal,
    });
  } catch {
    return problem(503, 'UPSTREAM_UNAVAILABLE', 'Twiggy is unavailable, try again shortly');
  }
  const headers = new Headers({ 'cache-control': 'no-store' });
  const type = upstream.headers.get('content-type');
  if (type) headers.set('content-type', type);
  return new Response(upstream.body, { status: upstream.status, headers });
}

export const safePath = (segments: string[]): string | undefined =>
  segments.every((segment) => /^[\w-]+$/.test(segment)) ? segments.join('/') : undefined;
