import { AppError } from '@twiggy/service-kit';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { Redis } from 'ioredis';

const WINDOW_SECONDS = 60;

/** Fixed one-minute window per client address. */
export function rateLimit(redis: Redis, bucket: string, perMinute: number) {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const key = `rate:${bucket}:${request.ip}`;
    const results = await redis
      .multi()
      .set(key, 0, 'EX', WINDOW_SECONDS, 'NX')
      .incr(key)
      .exec()
      // Losing Redis should not take the whole API down.
      .catch(() => null);
    const count = Number(results?.[1]?.[1] ?? 0);
    if (count > perMinute) {
      reply.header('retry-after', WINDOW_SECONDS);
      throw new AppError('RATE_LIMITED', 'Too many requests, try again shortly');
    }
  };
}
