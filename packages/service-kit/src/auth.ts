import type { FastifyRequest } from 'fastify';
import { importPKCS8, importSPKI, jwtVerify, SignJWT } from 'jose';
import { AppError } from './app-error.ts';

const ALGORITHM = 'EdDSA';
const ISSUER = 'twiggy-identity';
const AUDIENCE = 'twiggy-internal';

export type Principal =
  /** `assistant`: the caller holds a token made for an outside assistant. */
  { kind: 'user'; userId: string; assistant?: boolean } | { kind: 'service'; service: string };

declare module 'fastify' {
  interface FastifyRequest {
    principal: Principal | null;
  }
}

const decodeKey = (value: string): string => Buffer.from(value, 'base64').toString('utf8');

export async function createSigner(privateKeyBase64: string) {
  const key = await importPKCS8(decodeKey(privateKeyBase64), ALGORITHM);
  return (principal: Principal, ttlSeconds: number): Promise<string> =>
    new SignJWT({
      kind: principal.kind,
      ...(principal.kind === 'user' && principal.assistant && { assistant: true }),
    })
      .setProtectedHeader({ alg: ALGORITHM })
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setSubject(principal.kind === 'user' ? principal.userId : principal.service)
      .setIssuedAt()
      .setExpirationTime(`${ttlSeconds}s`)
      .sign(key);
}

export type Verifier = (jwt: string) => Promise<Principal>;

export async function createVerifier(publicKeyBase64: string): Promise<Verifier> {
  const key = await importSPKI(decodeKey(publicKeyBase64), ALGORITHM);
  return async (jwt) => {
    try {
      const { payload } = await jwtVerify(jwt, key, {
        algorithms: [ALGORITHM],
        issuer: ISSUER,
        audience: AUDIENCE,
        requiredClaims: ['sub', 'exp'],
      });
      const subject = payload.sub as string;
      if (payload.kind === 'user') {
        return {
          kind: 'user',
          userId: subject,
          ...(payload.assistant === true && { assistant: true }),
        };
      }
      if (payload.kind === 'service') return { kind: 'service', service: subject };
    } catch {
      // Falls through: the reason is not useful to a caller.
    }
    throw new AppError('UNAUTHENTICATED', 'Invalid or expired credentials');
  };
}

export function bearerFrom(header: string | undefined): string {
  const match = /^Bearer\s+(\S+)$/i.exec(header ?? '');
  if (!match?.[1]) throw new AppError('UNAUTHENTICATED', 'A bearer token is required');
  return match[1];
}

/** The verified user of this request. The only source of a user id inside services. */
export function currentUser(request: FastifyRequest): string {
  if (request.principal?.kind !== 'user') {
    throw new AppError('UNAUTHENTICATED', 'A user is required');
  }
  return request.principal.userId;
}

export const isAssistant = (request: FastifyRequest): boolean =>
  request.principal?.kind === 'user' && request.principal.assistant === true;

/** For what only the user may do, never an assistant acting for them. */
export function userThemselves(request: FastifyRequest): string {
  if (isAssistant(request)) throw new AppError('FORBIDDEN', 'Only you can do this, on the website');
  return currentUser(request);
}

/** Rejects user tokens on internal endpoints that act outside a user request. */
export function requireService(...allowed: string[]) {
  return async (request: FastifyRequest): Promise<void> => {
    if (request.principal?.kind !== 'service' || !allowed.includes(request.principal.service)) {
      throw new AppError('FORBIDDEN', 'This operation is internal');
    }
  };
}
