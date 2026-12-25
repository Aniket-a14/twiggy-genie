import { cookies } from 'next/headers';
import { fromThisSite, GATEWAY_URL, problem, SESSION_COOKIE, sessionToken } from '@/lib/server';

export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (!fromThisSite(request)) return problem(403, 'FORBIDDEN', 'Request refused');
  const jar = await cookies();

  if (action === 'logout') {
    const token = await sessionToken();
    if (token) {
      await fetch(`${GATEWAY_URL}/api/auth/logout`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}` },
      }).catch(() => undefined);
    }
    jar.delete(SESSION_COOKIE);
    return new Response(null, { status: 204 });
  }
  if (action !== 'login' && action !== 'register') return problem(404, 'NOT_FOUND', 'Not found');

  const upstream = await fetch(`${GATEWAY_URL}/api/auth/${action}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: await request.text(),
    cache: 'no-store',
  }).catch(() => undefined);
  if (!upstream) return problem(503, 'UPSTREAM_UNAVAILABLE', 'Twiggy is unavailable');
  const body = await upstream.json();
  if (!upstream.ok) return Response.json(body, { status: upstream.status });

  jar.set(SESSION_COOKIE, body.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: new Date(body.expires_at),
  });
  return Response.json({ ok: true });
}
