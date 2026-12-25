/** Moves each order to its next stage once it has spent long enough in the current one. */
import { dueOrdersSchema } from '@twiggy/contracts';
import { AppError, type ServiceClient } from '@twiggy/service-kit';
import { z } from 'zod';

export function createSimulator(
  orders: ServiceClient,
  serviceToken: () => Promise<string>,
  stageSeconds: number,
) {
  return async function tick(): Promise<number> {
    const jwt = await serviceToken();
    const due = await orders(`/v1/internal/orders/due?older_than_seconds=${stageSeconds}`, {
      jwt,
      response: dueOrdersSchema,
    });
    let advanced = 0;
    for (const order of due.orders) {
      try {
        await orders(`/v1/internal/orders/${order.order_id}/advance`, {
          method: 'POST',
          jwt,
          body: { from: order.status },
          response: z.unknown(),
          // Safe to repeat: it only moves an order that is still in `from`.
          idempotent: true,
        });
        advanced++;
      } catch (error) {
        // Cancelled or already moved since it was listed.
        if (!(error instanceof AppError && error.code === 'INVALID_TRANSITION')) throw error;
      }
    }
    return advanced;
  };
}
