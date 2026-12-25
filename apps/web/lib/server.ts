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

/** Headers that describe this hop or this site, and must not travel on. */
const NOT_FORWARDED =
  /^(host|cookie|connection|content-length|accept-encoding|x-forwarded-|x-real-ip|x-vercel-)/;

/**
 * Relays a caller that brings its own bearer token, for the two public contracts. The browser
 * session is deliberately never attached here.
 */
export async function passThrough(request: Request, path: string): Promise<Response> {
  const headers = new Headers([...request.headers].filter(([name]) => !NOT_FORWARDED.test(name)));
  let upstream: Response;
  try {
    upstream = await fetch(`${GATEWAY_URL}${path}`, {
      method: request.method,
      headers,
      body: request.method === 'POST' ? await request.text() : null,
      cache: 'no-store',
      signal: request.signal,
    });
  } catch {
    return problem(503, 'UPSTREAM_UNAVAILABLE', 'Twiggy is unavailable, try again shortly');
  }
  const answer = new Headers(upstream.headers);
  // fetch has already decompressed the body, so these no longer describe it.
  answer.delete('content-encoding');
  answer.delete('content-length');
  answer.delete('transfer-encoding');
  return new Response(upstream.body, { status: upstream.status, headers: answer });
}

export const safePath = (segments: string[]): string | undefined =>
  segments.every((segment) => /^[\w-]+$/.test(segment)) ? segments.join('/') : undefined;
