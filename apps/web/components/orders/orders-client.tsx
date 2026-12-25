'use client';

import type { Order } from '@twiggy/contracts';
import {
  Bike,
  CheckCircle2,
  ChefHat,
  Clock,
  Compass,
  Flame,
  MapPin,
  PackageCheck,
  Radio,
  ReceiptText,
  Sparkles,
  XCircle,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { VegMark } from '@/components/genie/veg-mark';
import { Header } from '@/components/header';
import { PageEnter } from '@/components/motion/primitives';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/field';
import { api, message } from '@/lib/api';
import { dishImage } from '@/lib/art';
import { cn, rupee } from '@/lib/utils';

const STAGES = [
  { key: 'PLACED', label: 'Placed', detail: 'Order confirmed', icon: ReceiptText },
  { key: 'ACCEPTED', label: 'Accepted', detail: 'Kitchen acknowledged', icon: ChefHat },
  { key: 'PREPARING', label: 'Preparing', detail: 'Fresh on the flame', icon: Flame },
  { key: 'OUT_FOR_DELIVERY', label: 'On the way', detail: 'Courier en route', icon: Bike },
  { key: 'DELIVERED', label: 'Delivered', detail: 'Enjoy your meal', icon: PackageCheck },
] as const;

const stageTime = (order: Order, stage: string) => {
  const entry = order.history.find((h) => h.status === stage);
  if (!entry) return null;
  return new Date(entry.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
};

function OrderCard({
  order,
  live,
  onCancel,
}: {
  order: Order;
  live: boolean;
  onCancel: (id: string) => void;
}) {
  const stageIdx = STAGES.findIndex((s) => s.key === order.status);
  const cancelled = order.status === 'CANCELLED';
  const progressPct = cancelled || stageIdx < 0 ? 0 : (stageIdx / (STAGES.length - 1)) * 100;

  return (
    <article
      className={cn(
        'overflow-hidden rounded-3xl border bg-card shadow-[0_14px_40px_-28px_rgba(26,20,16,0.28)]',
        live ? 'border-brass/65 ring-1 ring-brass/25' : 'border-line',
      )}
    >
      {/* Top status bar */}
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5',
          live ? 'border-obsidian-line bg-obsidian text-cream' : 'border-line bg-cream/65 text-ink',
        )}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {live && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-white uppercase">
                <Radio className="size-3 animate-pulse" aria-hidden />
                Live Tracking
              </span>
            )}
            {order.status === 'DELIVERED' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-veg/15 px-2.5 py-0.5 text-xs font-semibold text-veg">
                <CheckCircle2 className="size-3.5" aria-hidden />
                Delivered
              </span>
            )}
            {cancelled && (
              <span className="inline-flex items-center gap-1 rounded-full bg-nonveg/12 px-2.5 py-0.5 text-xs font-semibold text-nonveg">
                <XCircle className="size-3.5" aria-hidden />
                Cancelled
              </span>
            )}
            <span className={cn('font-mono text-[11px]', live ? 'text-cream/60' : 'text-muted')}>
              #{order.order_id.slice(0, 8)}
            </span>
          </div>
          <Link
            href={`/restaurants/${order.restaurant.id}`}
            className={cn(
              'mt-1 block font-display text-xl font-semibold hover:underline',
              live ? 'text-cream' : 'text-ink',
            )}
          >
            {order.restaurant.name}
          </Link>
        </div>

        <div className="text-right">
          <p
            className={cn(
              'tabular-nums font-display text-xl font-bold',
              live ? 'text-brass-bright' : 'text-ink',
            )}
          >
            {rupee(order.total)}
          </p>
          <p className={cn('text-xs', live ? 'text-cream/70' : 'text-muted')}>
            {live ? `ETA ~${order.eta_minutes} min · COD` : 'Cash on delivery'}
          </p>
        </div>
      </div>

      <div className="space-y-5 p-5">
        {/* Live 5-Stage Journey */}
        {!cancelled && (
          <div className="space-y-3">
            <div className="relative hidden h-1.5 w-full overflow-hidden rounded-full bg-cream-deep sm:block">
              <div
                style={{ width: `${Math.max(8, progressPct)}%` }}
                className="h-full rounded-full bg-gradient-to-r from-brass to-brand transition-all duration-500"
              />
            </div>

            <ol className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {STAGES.map((stage, index) => {
                const reached = index <= stageIdx;
                const current = stage.key === order.status;
                const Icon = stage.icon;
                const time = stageTime(order, stage.key);
                return (
                  <li
                    key={stage.key}
                    aria-current={current ? 'step' : undefined}
                    className={cn(
                      'flex flex-col items-center rounded-2xl border p-2 text-center transition-colors sm:p-2.5',
                      current
                        ? 'border-brand/50 bg-brand-tint/65 text-brand-dark'
                        : reached
                          ? 'border-brass/35 bg-brass-soft/55 text-ink'
                          : 'border-line/70 bg-cream/35 text-muted',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-7 items-center justify-center rounded-full sm:size-8',
                        current
                          ? 'bg-brand text-white shadow-sm'
                          : reached
                            ? 'bg-obsidian text-brass-bright'
                            : 'bg-cream-deep text-muted',
                      )}
                    >
                      <Icon className="size-3.5 sm:size-4" aria-hidden />
                    </span>
                    <span className="mt-1.5 text-[10px] leading-tight font-semibold sm:text-xs">
                      {stage.label}
                    </span>
                    {time && (
                      <span className="mt-0.5 hidden font-mono text-[10px] text-muted sm:block">
                        {time}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        )}

        {/* Ordered Dishes with Blender thumbnails */}
        <ul className="space-y-2 border-t border-line/80 pt-4">
          {order.items.map((item) => (
            <li
              key={item.dish_id}
              className="flex items-center gap-3 rounded-xl bg-cream/45 px-3 py-2"
            >
              <Image
                src={dishImage(item.name)}
                alt=""
                width={44}
                height={44}
                unoptimized
                className="size-11 shrink-0 rounded-lg bg-obsidian object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <VegMark type={item.veg_type} />
                  <p className="truncate text-sm font-medium text-ink">
                    {item.quantity} × {item.name}
                  </p>
                </div>
                {item.allergens.length > 0 && (
                  <p className="text-[11px] text-muted">
                    Allergens: {item.allergens.join(', ').replaceAll('_', ' ')}
                  </p>
                )}
              </div>
              <span className="tabular-nums text-sm font-semibold text-ink">
                {rupee(item.line_total)}
              </span>
            </li>
          ))}
        </ul>

        {/* Itemized charges + metadata */}
        <div className="grid gap-3 border-t border-dashed border-line pt-4 text-xs sm:grid-cols-2">
          <div className="space-y-1.5 text-muted">
            <p className="flex items-start gap-1.5">
              <MapPin className="mt-0.5 size-3.5 shrink-0 text-brass" aria-hidden />
              <span>{order.delivery_address}</span>
            </p>
            <p className="flex items-center gap-1.5">
              <Clock className="size-3.5 shrink-0 text-brass" aria-hidden />
              <span>Placed {new Date(order.placed_at).toLocaleString('en-IN')}</span>
            </p>
          </div>

          <dl className="space-y-1 sm:text-right">
            <div className="flex justify-between gap-4 text-muted sm:justify-end">
              <dt>Food</dt>
              <dd className="tabular-nums">{rupee(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between gap-4 text-muted sm:justify-end">
              <dt>Delivery &amp; Tax</dt>
              <dd className="tabular-nums">
                {rupee(order.delivery_fee)} + {rupee(order.tax)}
              </dd>
            </div>
          </dl>
        </div>

        {order.can_cancel && (
          <div className="flex justify-end border-t border-line/70 pt-3">
            <Button size="small" variant="danger" onClick={() => onCancel(order.order_id)}>
              Cancel order
            </Button>
          </div>
        )}
      </div>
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
    <div className="surface-parchment min-h-dvh pb-12">
      <Header />
      <PageEnter>
        <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-8" aria-live="polite">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] font-semibold tracking-widest text-brass uppercase">
                Live Kitchen Telemetry
              </p>
              <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                Your orders
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/explore"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-card px-4 text-xs font-semibold text-ink hover:border-brass"
              >
                <Compass className="size-3.5 text-brass" aria-hidden />
                Explore kitchens
              </Link>
              <Link
                href="/"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand px-4 text-xs font-semibold text-white hover:bg-brand-dark"
              >
                <Sparkles className="size-3.5" aria-hidden />
                New order with Genie
              </Link>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-2xl border border-nonveg/35 bg-nonveg/8 px-4 py-3 text-sm font-medium text-nonveg"
            >
              {error}
            </p>
          )}

          {!orders && !error && (
            <div className="space-y-4">
              <div className="h-56 animate-pulse rounded-3xl border border-line bg-card" />
              <div className="h-40 animate-pulse rounded-3xl border border-line bg-card/70" />
            </div>
          )}

          {orders?.length === 0 && (
            <Card className="space-y-4 py-14 text-center">
              <span className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-line bg-cream text-brass">
                <ReceiptText className="size-6" aria-hidden />
              </span>
              <div className="space-y-1">
                <p className="font-display text-2xl font-semibold text-ink">No orders yet</p>
                <p className="mx-auto max-w-sm text-sm text-muted">
                  Once you confirm an order with Genie, live kitchen and courier stages stream here
                  automatically.
                </p>
              </div>
              <div className="flex justify-center gap-3 pt-1">
                <Link
                  href="/"
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark"
                >
                  <Sparkles className="size-4" aria-hidden />
                  Chat with Genie
                </Link>
                <Link
                  href="/explore"
                  className="inline-flex h-10 items-center rounded-full border border-line bg-card px-5 text-sm font-semibold text-ink hover:border-brass"
                >
                  Browse kitchens
                </Link>
              </div>
            </Card>
          )}

          {activeOrders.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-mono text-xs font-semibold tracking-widest text-brand uppercase">
                In Progress ({activeOrders.length})
              </h2>
              {activeOrders.map((order) => (
                <OrderCard key={order.order_id} order={order} live onCancel={cancel} />
              ))}
            </section>
          )}

          {pastOrders.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-mono text-xs font-semibold tracking-widest text-muted uppercase">
                Order History ({pastOrders.length})
              </h2>
              {pastOrders.map((order) => (
                <OrderCard key={order.order_id} order={order} live={false} onCancel={cancel} />
              ))}
            </section>
          )}
        </main>
      </PageEnter>
    </div>
  );
}
