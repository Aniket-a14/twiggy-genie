import type { OrderStatus } from '@twiggy/contracts';

const NEXT: Partial<Record<OrderStatus, OrderStatus>> = {
  PLACED: 'ACCEPTED',
  ACCEPTED: 'PREPARING',
  PREPARING: 'OUT_FOR_DELIVERY',
  OUT_FOR_DELIVERY: 'DELIVERED',
};

/** Food already being prepared cannot be cancelled. */
export const CANCELLABLE: readonly OrderStatus[] = ['PLACED', 'ACCEPTED'];

export const nextStatus = (status: OrderStatus): OrderStatus | undefined => NEXT[status];
export const canCancel = (status: OrderStatus): boolean => CANCELLABLE.includes(status);
