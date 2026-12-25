import type { Database, ServiceClient } from '@twiggy/service-kit';
import { asc, eq, isNull, sql } from 'drizzle-orm';
import { z } from 'zod';
import { outbox } from '../infrastructure/schema.ts';

/** Delivers "this cart was ordered" to the cart service until it succeeds. */
export function createOutbox(
  database: Database,
  cart: ServiceClient,
  serviceToken: () => Promise<string>,
) {
  return {
    async flush(): Promise<void> {
      const waiting = await database
        .select()
        .from(outbox)
        .where(isNull(outbox.processedAt))
        .orderBy(asc(outbox.id))
        .limit(20);
      for (const entry of waiting) {
        await cart('/v1/internal/cart/consume', {
          method: 'POST',
          jwt: await serviceToken(),
          body: entry.payload,
          response: z.unknown(),
          idempotent: true,
        });
        await database
          .update(outbox)
          .set({ processedAt: sql`now()` })
          .where(eq(outbox.id, entry.id));
      }
    },
  };
}

export type Outbox = ReturnType<typeof createOutbox>;
