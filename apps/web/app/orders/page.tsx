'use client';

import type { Order } from '@twiggy/contracts';
import { useCallback, useEffect, useState } from 'react';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/field';
import { api, message } from '@/lib/api';
import { rupee } from '@/lib/utils';

const STAGES = ['PLACED', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'];
const words = (status: string) => status.toLowerCase().replaceAll('_', ' ');

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>();
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api<{ orders: Order[] }>('/api/twiggy/orders')
      .then((found) => setOrders(found.orders))
      .catch((failure) => setError(message(failure)));
  }, []);

  useEffect(() => {
    load();
    // The server pushes each status change; the list is then re-read.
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

  return (
    <>
      <Header />
      <main className="mx-auto max-w-2xl space-y-3 p-4" aria-live="polite">
        <h1 className="text-xl font-semibold">Your orders</h1>
        {error && (
          <p role="alert" className="text-sm text-nonveg">
            {error}
          </p>
        )}
        {!orders && !error && <p className="text-muted">Loading…</p>}
        {orders?.length === 0 && <p className="text-muted">No orders yet.</p>}
        {orders?.map((order) => (
          <Card key={order.order_id} className="space-y-3">
            <div className="flex justify-between gap-2">
              <div>
                <h2 className="font-medium">{order.restaurant.name}</h2>
                <p className="text-sm text-muted">
                  {order.items.map((item) => `${item.quantity} × ${item.name}`).join(', ')}
                </p>
              </div>
              <p className="font-semibold">{rupee(order.total)}</p>
            </div>
            {order.status === 'CANCELLED' ? (
              <p className="text-sm text-nonveg">Cancelled</p>
            ) : (
              <ol className="flex gap-1">
                {STAGES.map((stage, index) => {
                  const reached = index <= STAGES.indexOf(order.status);
                  return (
                    <li key={stage} className="flex-1" aria-current={stage === order.status}>
                      <span className={`block h-1.5 rounded ${reached ? 'bg-brand' : 'bg-line'}`} />
                      <span className={`text-[11px] ${reached ? '' : 'text-muted'}`}>
                        {words(stage)}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
            <div className="flex items-center justify-between text-xs text-muted">
              <span>{new Date(order.placed_at).toLocaleString('en-IN')}</span>
              {order.can_cancel && (
                <Button size="small" variant="outline" onClick={() => cancel(order.order_id)}>
                  Cancel order
                </Button>
              )}
            </div>
          </Card>
        ))}
      </main>
    </>
  );
}
