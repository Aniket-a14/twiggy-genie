import type { Database, ServiceClient } from '@twiggy/service-kit';
import { and, asc, eq, isNull, sql } from 'drizzle-orm';
import { z } from 'zod';
import { outbox } from '../infrastructure/schema.ts';

/** Delivers "this cart was ordered" to the cart service until it succeeds. */
export function createOutbox(
  database: Database,
  cart: ServiceClient,
  serviceToken: () => Promise<string>,
) {
  const waiting = (userId?: string) =>
    database
      .select()
      .from(outbox)
      .where(
        and(
          isNull(outbox.processedAt),
          userId === undefined ? undefined : sql`${outbox.payload}->>'user_id' = ${userId}`,
        ),
      )
      .orderBy(asc(outbox.id))
      .limit(20);

  async function deliver(entry: typeof outbox.$inferSelect): Promise<void> {
    await cart('/v1/internal/cart/consume', {
      method: 'POST',
      jwt: await serviceToken(),
      body: entry.payload,
      response: z.unknown(),
      idempotent: true,
    });
    await database.update(outbox).set({ processedAt: sql`now()` }).where(eq(outbox.id, entry.id));
  }

  return {
    /** Retries everything waiting. One entry that fails does not hold up the others. */
    async flush(): Promise<void> {
      const failures: unknown[] = [];
      for (const entry of await waiting()) {
        await deliver(entry).catch((error) => failures.push(error));
      }
      if (failures.length > 0) throw failures[0];
    },

    /** Throws unless this user's earlier orders have all been taken out of their cart. */
    async settle(userId: string): Promise<void> {
      for (const entry of await waiting(userId)) await deliver(entry);
    },
  };
}

export type Outbox = ReturnType<typeof createOutbox>;
