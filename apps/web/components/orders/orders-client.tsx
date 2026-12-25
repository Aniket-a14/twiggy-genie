'use client';

import type { Order } from '@twiggy/contracts';
import { Check, Clock, MapPin } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { DishPhoto } from '@/components/counter/dish-photo';
import { CounterFooter } from '@/components/counter/footer';
import {
  BillRow,
  OrderSpikeIcon,
  Perforation,
  RubberStamp,
  TornEdge,
} from '@/components/counter/paper-primitives';
import { VegMark } from '@/components/genie/veg-mark';
import { Header } from '@/components/header';
import { Approvals } from '@/components/orders/approvals';
import { Button } from '@/components/ui/button';
import { api, message } from '@/lib/api';
import { dishImage } from '@/lib/art';
import { cn, rupee } from '@/lib/utils';

const STAGES = [
  { key: 'PLACED', label: 'Placed', detail: 'Ticket received' },
  { key: 'ACCEPTED', label: 'Accepted', detail: 'Kitchen confirmed' },
  { key: 'PREPARING', label: 'Preparing', detail: 'Cooking now' },
  { key: 'OUT_FOR_DELIVERY', label: 'On the way', detail: 'Rider out' },
  { key: 'DELIVERED', label: 'Delivered', detail: 'Handed over' },
] as const;

const STATUS_STAMP: Record<
  Order['status'],
  { label: string; tone: 'stamp' | 'veg' | 'nonveg' | 'ink' }
> = {
  PLACED: { label: 'PLACED · COD', tone: 'stamp' },
  ACCEPTED: { label: 'ACCEPTED', tone: 'stamp' },
  PREPARING: { label: 'PREPARING', tone: 'stamp' },
  OUT_FOR_DELIVERY: { label: 'ON THE WAY', tone: 'stamp' },
  DELIVERED: { label: 'DELIVERED', tone: 'veg' },
  CANCELLED: { label: 'CANCELLED', tone: 'nonveg' },
};

const stageTime = (order: Order, stage: string) => {
  const entry = order.history.find((h) => h.status === stage);
  if (!entry) return null;
  return new Date(entry.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
};

function OrderTicket({
  order,
  onSpike,
  onCancel,
}: {
  order: Order;
  onSpike: boolean;
  onCancel: (id: string) => Promise<void>;
}) {
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const stageIdx = STAGES.findIndex((s) => s.key === order.status);
  const cancelled = order.status === 'CANCELLED';
  const stamp = STATUS_STAMP[order.status];
  const paperTone = cancelled ? 'pink' : 'thermal';

  async function confirmCancel() {
    setCancelling(true);
    try {
      await onCancel(order.order_id);
    } finally {
      setCancelling(false);
      setConfirmingCancel(false);
    }
  }

  return (
    <article className="shadow-slip-lg">
      <TornEdge position="top" tone={paperTone} />
      <div
        className={cn(
          'overflow-x-clip border-x px-4 pt-3 pb-5 sm:px-7 sm:pt-4 sm:pb-6',
          cancelled ? 'border-nonveg/40 bg-bill-pink' : 'border-ink/25 bg-thermal',
        )}
      >
        {/* Punch hole (for spike) + real ticket header bar */}
        <div className="flex flex-col items-center">
          <span
            aria-hidden="true"
            className={cn(
              'mb-2.5 size-3.5 rounded-full border bg-counter',
              onSpike ? 'border-ink ring-2 ring-ink/30' : 'border-ink/35',
            )}
          />
          <div className="flex w-full flex-wrap items-center justify-between gap-2 border-y-2 border-ink py-1.5 font-mono text-[11px] font-bold text-ink">
            <span>ORDER ID {order.order_id.slice(0, 8).toUpperCase()}</span>
            <span>{onSpike ? 'FILED ON SPIKE' : 'LIVE KITCHEN TICKET'}</span>
          </div>
        </div>

        {/* Restaurant, Status Stamp & Total */}
        <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <Link
              href={`/restaurants/${order.restaurant.id}`}
              className="block font-display text-3xl leading-none font-extrabold text-ink hover:text-stamp"
            >
              {order.restaurant.name}
            </Link>
            <p className="font-mono text-xs text-muted">
              {!onSpike ? `ETA ~${order.eta_minutes} min · Cash on delivery` : 'Cash on delivery'}
            </p>
            {!cancelled && order.status !== 'DELIVERED' && (
              <p className="font-mono text-[11px] text-muted">
                Demo speed: the kitchen and rider are simulated, so stages move much faster than the
                ETA.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end sm:gap-1.5">
            <RubberStamp tone={stamp.tone} rotate="-3deg">
              {stamp.label}
            </RubberStamp>
            <p className="font-mono text-xl font-bold text-ink tabular-nums">
              {rupee(order.total)}
            </p>
          </div>
        </div>

        {/* Step-by-step stamped delivery status */}
        {!cancelled && (
          <div className="mt-4">
            <p className="mb-2 font-mono text-[11px] font-bold text-muted uppercase">
              Delivery stages
            </p>
            <ol className="grid grid-cols-1 gap-1.5 sm:grid-cols-5">
              {STAGES.map((stage, index) => {
                const reached = index <= stageIdx;
                const current = stage.key === order.status;
                const time = stageTime(order, stage.key);

                return (
                  <li
                    key={stage.key}
                    aria-current={current ? 'step' : undefined}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 font-mono text-xs sm:flex-col sm:items-start sm:justify-start sm:gap-1',
                      current
                        ? 'border-2 border-stamp bg-stamp-tint text-stamp'
                        : reached
                          ? 'border-veg/70 bg-bill-yellow/65 text-ink'
                          : 'border-dashed border-ink/30 bg-thermal-deep/45 text-muted',
                    )}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className={cn(
                          'inline-flex size-4 shrink-0 items-center justify-center border text-[10px] font-bold',
                          current
                            ? 'border-stamp bg-stamp text-thermal'
                            : reached
                              ? 'border-veg bg-thermal text-veg'
                              : 'border-ink/35 bg-thermal text-muted',
                        )}
                      >
                        {reached ? <Check className="size-3 stroke-[3]" /> : ''}
                      </span>
                      <span className="font-bold">{stage.label}</span>
                    </div>
                    <span className="text-[11px] tabular-nums opacity-85">
                      {time ?? (reached ? stage.detail : 'Pending')}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        )}

        {cancelled && (
          <div className="mt-4 rounded-[2px] border border-nonveg/60 bg-thermal/80 px-3 py-2 font-mono text-xs text-nonveg">
            <span className="font-bold">Cancelled</span>
            {stageTime(order, 'CANCELLED') && (
              <span className="tabular-nums"> at {stageTime(order, 'CANCELLED')}</span>
            )}
          </div>
        )}

        <Perforation
          bleedClass="-mx-4 sm:-mx-7"
          lineClass={cancelled ? 'border-nonveg/35' : 'border-ink/30'}
        />

        {/* Ruled Dish List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between border-b border-ink/40 pb-1 font-mono text-[10px] font-bold text-ink/75 uppercase">
            <span>Items ordered</span>
            <span>Amount</span>
          </div>

          <ul className="divide-y divide-dashed divide-ink/30">
            {order.items.map((item) => (
              <li key={item.dish_id} className="flex items-start gap-2.5 py-2">
                <DishPhoto
                  src={dishImage(item.name)}
                  dishName={item.name}
                  alt=""
                  compact
                  aspectClass="aspect-square"
                  className="size-11 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start gap-1.5">
                    <VegMark type={item.veg_type} className="mt-0.5" />
                    <p className="text-sm leading-tight font-bold text-ink">
                      {item.quantity} × {item.name}
                    </p>
                  </div>
                  {item.allergens.length > 0 && (
                    <p className="mt-0.5 font-mono text-[11px] text-nonveg">
                      Allergens: {item.allergens.join(', ').replaceAll('_', ' ')}
                    </p>
                  )}
                </div>
                <span className="shrink-0 font-mono text-sm font-bold text-ink tabular-nums">
                  {rupee(item.line_total)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Dot-leader Bill Summary */}
        <div className="mt-3 space-y-1 border-t border-dashed border-ink/40 pt-2.5">
          <BillRow label="Food" value={rupee(order.subtotal)} muted />
          <BillRow label="Delivery" value={rupee(order.delivery_fee)} muted />
          <BillRow label="Tax" value={rupee(order.tax)} muted />
          <div className="border-t-2 border-double border-ink pt-2">
            <BillRow label="TOTAL (CASH ON DELIVERY)" value={rupee(order.total)} bold />
          </div>
        </div>

        {/* Address & Placed Timestamp */}
        <div className="mt-3.5 space-y-1 border-t border-dashed border-ink/30 pt-3 font-mono text-xs text-muted">
          <p className="flex items-start gap-1.5">
            <MapPin className="mt-0.5 size-3.5 shrink-0 text-ink" aria-hidden="true" />
            <span>{order.delivery_address}</span>
          </p>
          <p className="flex items-center gap-1.5">
            <Clock className="size-3.5 shrink-0 text-ink" aria-hidden="true" />
            <span>Placed {new Date(order.placed_at).toLocaleString('en-IN')}</span>
          </p>
        </div>

        {/* Cancel Order with Confirmation */}
        {order.can_cancel && (
          <div className="mt-4 border-t border-ink/30 pt-3.5">
            {confirmingCancel ? (
              <section
                aria-label="Confirm order cancellation"
                className="rounded-[2px] border-2 border-nonveg bg-bill-pink p-3.5 shadow-slip-sm"
              >
                <p className="font-display text-xl leading-tight font-extrabold text-ink uppercase">
                  Cancel this ticket?
                </p>
                <p className="mt-1 font-mono text-xs text-ink/90">
                  Cancel your {rupee(order.total)} order from {order.restaurant.name}. This cannot
                  be undone.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    size="small"
                    variant="danger"
                    disabled={cancelling}
                    onClick={confirmCancel}
                  >
                    {cancelling ? 'Cancelling…' : 'Yes, cancel order'}
                  </Button>
                  <Button
                    size="small"
                    variant="outline"
                    disabled={cancelling}
                    onClick={() => setConfirmingCancel(false)}
                  >
                    Keep order
                  </Button>
                </div>
              </section>
            ) : (
              <div className="flex justify-end">
                <Button size="small" variant="danger" onClick={() => setConfirmingCancel(true)}>
                  Cancel order
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
      <TornEdge position="bottom" tone={paperTone} />
    </article>
  );
}

export function OrdersClient() {
  const [orders, setOrders] = useState<Order[]>();
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api<{ orders: Order[] }>('/api/twiggy/orders')
      .then((found) => setOrders(found.orders))
      .catch((failure) => setError(message(failure)));
  }, []);

  useEffect(() => {
    load();
    const stream = new EventSource('/api/twiggy/orders/events');
    stream.addEventListener('order', load);
    return () => stream.close();
  }, [load]);

  async function cancel(id: string) {
    setError('');
    try {
      await api(`/api/twiggy/orders/${id}/cancel`, { method: 'POST' });
    } catch (failure) {
      setError(message(failure));
    }
    load();
  }

  const activeOrders =
    orders?.filter((o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED') ?? [];
  const pastOrders =
    orders?.filter((o) => o.status === 'DELIVERED' || o.status === 'CANCELLED') ?? [];

  return (
    <div className="counter-surface flex min-h-dvh flex-col text-ink">
      <Header />

      <main
        className="mx-auto w-full max-w-4xl flex-1 space-y-7 px-3 py-6 sm:px-6 sm:py-8"
        aria-live="polite"
      >
        {/* Top Counter Heading Strip */}
        <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-counter-line pb-4 text-board-text">
          <div>
            <h1 className="font-display text-4xl leading-none font-extrabold tracking-wide uppercase sm:text-5xl">
              Your orders
            </h1>
            <p className="mt-1 font-mono text-xs text-board-text/80">
              Live kitchen tickets update here step by step. Finished tickets go on the spike.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/explore"
              className="inline-flex h-9 items-center rounded-[2px] border border-board-text/45 bg-counter-deep px-3.5 font-mono text-xs font-bold text-board-text hover:border-board-rate"
            >
              Browse restaurants
            </Link>
            <Link
              href="/"
              className="inline-flex h-9 items-center rounded-[2px] border-2 border-stamp-dark bg-stamp px-3.5 font-mono text-xs font-bold text-thermal shadow-slip-sm hover:bg-stamp-dark"
            >
              Order with Genie
            </Link>
          </div>
        </div>

        <Approvals />

        {error && (
          <p
            role="alert"
            className="rounded-[2px] border-2 border-nonveg bg-bill-pink px-4 py-3 font-mono text-xs font-bold text-nonveg shadow-slip"
          >
            {error}
          </p>
        )}

        {/* Loading state */}
        {!orders && !error && (
          <div className="space-y-5" aria-busy="true">
            <div className="h-56 rounded-[2px] border border-ink/25 bg-thermal/90 p-5 shadow-slip">
              <div className="h-6 w-1/3 bg-thermal-deep" />
              <div className="mt-4 h-16 w-full bg-thermal-deep" />
              <div className="mt-4 h-12 w-full bg-thermal-deep" />
            </div>
          </div>
        )}

        {/* Empty state */}
        {orders?.length === 0 && (
          <div className="mx-auto max-w-lg shadow-slip-lg">
            <TornEdge position="top" tone="thermal" />
            <div className="border-x border-ink/25 bg-thermal px-6 py-8 text-center">
              <div className="flex justify-center">
                <OrderSpikeIcon className="h-14 w-10" />
              </div>
              <h2 className="mt-3 font-display text-3xl font-extrabold text-ink uppercase">
                No orders yet
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
                Once you confirm a bill with Genie, your kitchen ticket prints here and updates as
                the kitchen prepares and sends it.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <Link
                  href="/"
                  className="inline-flex h-9 items-center rounded-[2px] border-2 border-stamp-dark bg-stamp px-4 font-mono text-xs font-bold text-thermal shadow-slip-sm hover:bg-stamp-dark"
                >
                  Chat with Genie
                </Link>
                <Link
                  href="/explore"
                  className="inline-flex h-9 items-center rounded-[2px] border border-ink/45 bg-thermal px-4 font-mono text-xs font-bold text-ink shadow-slip-sm hover:bg-bill-yellow"
                >
                  Browse restaurants
                </Link>
              </div>
            </div>
            <TornEdge position="bottom" tone="thermal" />
          </div>
        )}

        {/* Active Kitchen Tickets */}
        {activeOrders.length > 0 && (
          <section className="space-y-5" aria-labelledby="active-orders-heading">
            <div className="flex items-center justify-between">
              <h2
                id="active-orders-heading"
                className="font-display text-2xl leading-none font-extrabold text-board-rate uppercase"
              >
                On the counter ({activeOrders.length})
              </h2>
            </div>
            {activeOrders.map((order) => (
              <OrderTicket key={order.order_id} order={order} onSpike={false} onCancel={cancel} />
            ))}
          </section>
        )}

        {/* Delivered & Cancelled Tickets on the Spike */}
        {pastOrders.length > 0 && (
          <section className="space-y-5" aria-labelledby="spike-orders-heading">
            <div className="kraft-paper flex items-center gap-3 rounded-[2px] border border-kraft-dark/70 px-4 py-3 text-ink shadow-slip">
              <OrderSpikeIcon className="h-10 w-8" />
              <div>
                <h2
                  id="spike-orders-heading"
                  className="font-display text-2xl leading-none font-extrabold uppercase"
                >
                  On the spike ({pastOrders.length})
                </h2>
                <p className="mt-0.5 font-mono text-xs text-ink/80">
                  Delivered and cancelled tickets filed here.
                </p>
              </div>
            </div>

            {pastOrders.map((order) => (
              <OrderTicket key={order.order_id} order={order} onSpike onCancel={cancel} />
            ))}
          </section>
        )}
      </main>

      <CounterFooter />
    </div>
  );
}
