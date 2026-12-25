import { errorBodySchema } from '@twiggy/contracts';
import type { z } from 'zod';
import { AppError } from './app-error.ts';

export interface CallContext {
  /** Internal JWT to forward. */
  jwt?: string | undefined;
  requestId?: string | undefined;
}

interface CallOptions<Output extends z.ZodType> extends CallContext {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  response: Output;
  timeoutMs?: number;
  /** Set only for calls that are safe to repeat. GET is always retried once. */
  idempotent?: boolean;
}

const DEFAULT_TIMEOUT_MS = 5_000;

/** A typed client for one internal service: timeouts, one safe retry, and error pass-through. */
export function createServiceClient(service: string, baseUrl: string) {
  return async function call<Output extends z.ZodType>(
    path: string,
    options: CallOptions<Output>,
  ): Promise<z.output<Output>> {
    const method = options.method ?? 'GET';
    const attempts = method === 'GET' || options.idempotent ? 2 : 1;
    const response = await send(service, `${baseUrl}${path}`, method, options, attempts);
    const body: unknown = response.status === 204 ? undefined : await response.json();
    if (!response.ok) {
      const failure = errorBodySchema.safeParse(body);
      if (failure.success && response.status < 500) {
        throw new AppError(failure.data.code, failure.data.message, failure.data.details);
      }
      throw unavailable(service);
    }
    return options.response.parse(body);
  };
}

async function send(
  service: string,
  url: string,
  method: string,
  options: CallOptions<z.ZodType>,
  attempts: number,
): Promise<Response> {
  const headers: Record<string, string> = {};
  if (options.jwt) headers.authorization = `Bearer ${options.jwt}`;
  if (options.requestId) headers['x-request-id'] = options.requestId;
  if (options.body !== undefined) headers['content-type'] = 'application/json';
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, {
        method,
        headers,
        body: options.body === undefined ? null : JSON.stringify(options.body),
        signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
      });
      if (response.status < 500 || attempt >= attempts) return response;
      await response.body?.cancel();
    } catch {
      if (attempt >= attempts) throw unavailable(service);
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

const unavailable = (service: string): AppError =>
  new AppError('UPSTREAM_UNAVAILABLE', 'A required service is unavailable, try again shortly', {
    service,
  });

export type ServiceClient = ReturnType<typeof createServiceClient>;
