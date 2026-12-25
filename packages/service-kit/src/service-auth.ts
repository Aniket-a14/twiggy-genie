import { internalTokenSchema } from '@twiggy/contracts';
import type { ServiceClient } from './http-client.ts';

/** A service's own short-lived token, cached until shortly before it expires. */
export function createServiceAuth(identity: ServiceClient, service: string, secret: string) {
  let cached: { jwt: string; renewAt: number } | undefined;
  return async (): Promise<string> => {
    if (cached && Date.now() < cached.renewAt) return cached.jwt;
    const issued = await identity('/v1/internal/tokens/service', {
      method: 'POST',
      body: { service, secret },
      response: internalTokenSchema,
      idempotent: true,
    });
    cached = { jwt: issued.jwt, renewAt: Date.now() + (issued.expires_in - 10) * 1000 };
    return cached.jwt;
  };
}
