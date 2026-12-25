/** Order status changes, published to Redis for live tracking. Postgres stays the truth. */
import { ORDER_EVENTS_CHANNEL, type OrderEvent, orderEventSchema } from '@twiggy/contracts';
import { Redis } from 'ioredis';

export type PublishEvent = (event: OrderEvent) => void;
type Listener = (event: OrderEvent) => void;

export async function createEventBus(url: string) {
  const publisher = new Redis(url, { maxRetriesPerRequest: 1 });
  const subscriber = new Redis(url);
  publisher.on('error', () => undefined);
  subscriber.on('error', () => undefined);
  const listeners = new Map<string, Set<Listener>>();

  subscriber.on('message', (_channel, message) => {
    const event = orderEventSchema.safeParse(JSON.parse(message));
    if (!event.success) return;
    for (const send of listeners.get(event.data.user_id) ?? []) send(event.data);
  });
  await subscriber.subscribe(ORDER_EVENTS_CHANNEL);

  return {
    publish: ((event) => {
      // A lost event only delays a screen update, so it never fails the request.
      publisher.publish(ORDER_EVENTS_CHANNEL, JSON.stringify(event)).catch(() => undefined);
    }) satisfies PublishEvent,

    subscribe(userId: string, listener: Listener): () => void {
      const own = listeners.get(userId) ?? new Set<Listener>();
      listeners.set(userId, own.add(listener));
      return () => {
        own.delete(listener);
        if (own.size === 0) listeners.delete(userId);
      };
    },

    close() {
      publisher.disconnect();
      subscriber.disconnect();
    },
  };
}

export type EventBus = Awaited<ReturnType<typeof createEventBus>>;
